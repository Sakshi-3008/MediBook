import Appointment from '../models/Appointment.js';
import Availability from '../models/Availability.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { clinicNow, futureSlotQuery } from '../utils/clinicTime.js';
import {
  createHttpError,
  normalizeString,
  requireValidObjectId,
  validateEmail,
  validateName,
  validatePhone
} from '../utils/validation.js';
import { serializeUser } from './authController.js';

function parseOptionalNumber(value, label, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw createHttpError(400, `${label} must be a valid number between ${min} and ${max}`);
  }
  return parsed;
}

export async function list(req, res) {
  const { search, specialization, sort = 'experience', page = 1, limit = 12, minExperience, maxFee } =
    req.query;

  const query = { approvalStatus: 'approved' };
  const trimmedSpec = normalizeString(specialization);
  if (trimmedSpec && trimmedSpec !== 'All specialties') {
    query.specialization = new RegExp(trimmedSpec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }

  const parsedMinExp = parseOptionalNumber(minExperience, 'Minimum experience', { min: 0, max: 80 });
  if (parsedMinExp !== null) {
    query.experience = { $gte: parsedMinExp };
  }

  const parsedMaxFee = parseOptionalNumber(maxFee, 'Maximum fee', { min: 0, max: 100000 });
  if (parsedMaxFee !== null) {
    query.consultationFee = { $lte: parsedMaxFee };
  }

  const pageNum = parseOptionalNumber(page, 'Page', { min: 1, max: 10000 }) || 1;
  const limitNum = Math.min(50, parseOptionalNumber(limit, 'Limit', { min: 1, max: 50 }) || 12);

  let docs = await Doctor.find(query).populate({
    path: 'userId',
    match: { isActive: true },
    select: 'name email phone profileImage'
  });

  docs = docs.filter((doc) => doc.userId);

  const searchTerm = normalizeString(search).toLowerCase();
  if (searchTerm) {
    docs = docs.filter((doc) => doc.userId.name.toLowerCase().includes(searchTerm));
  }

  docs.sort((a, b) =>
    sort === 'fee'
      ? a.consultationFee - b.consultationFee || b.experience - a.experience
      : b.experience - a.experience || a.consultationFee - b.consultationFee
  );

  const total = docs.length;
  const pages = Math.max(1, Math.ceil(total / limitNum));
  const paged = docs.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  const doctorIds = paged.map((doc) => doc._id);
  const slotCounts = doctorIds.length
    ? await Availability.aggregate([
        {
          $match: {
            doctorId: { $in: doctorIds },
            isActive: true,
            isBooked: false,
            ...futureSlotQuery()
          }
        },
        { $group: { _id: '$doctorId', count: { $sum: 1 } } }
      ])
    : [];

  const countMap = new Map(slotCounts.map((item) => [String(item._id), item.count]));
  const doctorsWithSlots = paged.map((doc) => ({
    ...doc.toObject(),
    availableSlotsCount: countMap.get(String(doc._id)) || 0
  }));

  res.json({
    doctors: doctorsWithSlots,
    total,
    page: pageNum,
    pages
  });
}

export async function detail(req, res) {
  requireValidObjectId(req.params.id, 'doctor');

  const doctor = await Doctor.findOne({
    _id: req.params.id,
    approvalStatus: 'approved'
  }).populate('userId', 'name email phone profileImage isActive');

  if (!doctor || !doctor.userId || !doctor.userId.isActive) {
    throw createHttpError(404, 'Doctor not found');
  }

  const availability = await Availability.find({
    doctorId: doctor._id,
    isBooked: false,
    isActive: true,
    ...futureSlotQuery()
  }).sort({ date: 1, startTime: 1 });

  res.json({ doctor, availability });
}

export async function profile(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found');
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};

  if (body.name !== undefined) {
    req.user.name = validateName(body.name);
  }
  if (body.phone !== undefined) {
    req.user.phone = validatePhone(body.phone, { required: false });
  }
  if (body.email !== undefined) {
    const email = validateEmail(body.email);
    if (await User.exists({ _id: { $ne: req.user._id }, email })) {
      throw createHttpError(409, 'An account with this email already exists');
    }
    req.user.email = email;
  }

  if (body.specialization !== undefined) {
    const spec = normalizeString(body.specialization);
    if (spec.length < 2 || spec.length > 100) {
      throw createHttpError(400, 'Specialization must be between 2 and 100 characters');
    }
    doctor.specialization = spec;
  }

  if (body.qualification !== undefined) {
    const qual = normalizeString(body.qualification);
    if (qual.length < 2 || qual.length > 120) {
      throw createHttpError(400, 'Qualification must be between 2 and 120 characters');
    }
    doctor.qualification = qual;
  }

  if (body.experience !== undefined && body.experience !== '') {
    const exp = Number(body.experience);
    if (!Number.isFinite(exp) || exp < 0 || exp > 80) {
      throw createHttpError(400, 'Years of experience must be between 0 and 80');
    }
    doctor.experience = Math.floor(exp);
  } else if (body.experience === '') {
    throw createHttpError(400, 'Enter years of experience');
  }

  if (body.consultationFee !== undefined && body.consultationFee !== '') {
    const fee = Number(body.consultationFee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 100000) {
      throw createHttpError(400, 'Consultation fee must be between 0 and 100000');
    }
    doctor.consultationFee = Math.round(fee);
  } else if (body.consultationFee === '') {
    throw createHttpError(400, 'Enter a valid consultation fee');
  }

  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string') {
      throw createHttpError(400, 'Biography must be text');
    }
    const bio = body.bio.trim();
    if (bio.length > 2000) {
      throw createHttpError(400, 'Biography must be 2000 characters or fewer');
    }
    doctor.bio = bio;
  }

  if (body.clinicAddress !== undefined) {
    if (typeof body.clinicAddress !== 'string') {
      throw createHttpError(400, 'Clinic address must be text');
    }
    const clinicAddress = body.clinicAddress.trim();
    if (clinicAddress.length > 300) {
      throw createHttpError(400, 'Clinic address must be 300 characters or fewer');
    }
    doctor.clinicAddress = clinicAddress;
  }

  if (body.profileImage !== undefined && typeof body.profileImage === 'string') {
    const image = body.profileImage.trim();
    doctor.profileImage = image;
    req.user.profileImage = image;
  }

  await Promise.all([doctor.save(), req.user.save()]);
  const updatedDoctor = await Doctor.findById(doctor._id).populate(
    'userId',
    'name email phone profileImage role isActive'
  );

  res.json({
    doctor: updatedDoctor,
    user: serializeUser(req.user),
    message: 'Profile saved successfully'
  });
}

export async function dashboard(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user._id }).populate(
    'userId',
    'name email phone profileImage role isActive'
  );
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found');
  }

  const appointments = await Appointment.find({ doctorId: doctor._id })
    .populate('patientId', 'name email phone profileImage')
    .populate({
      path: 'doctorId',
      select: 'specialization consultationFee clinicAddress',
      populate: { path: 'userId', select: 'name profileImage' }
    })
    .sort({ appointmentDate: 1, appointmentTime: 1 });

  const todayDate = clinicNow().date;

  res.json({
    doctor,
    appointments,
    total: appointments.length,
    pending: appointments.filter((a) => a.status === 'pending').length,
    confirmed: appointments.filter((a) => a.status === 'confirmed').length,
    rejected: appointments.filter((a) => a.status === 'rejected').length,
    cancelled: appointments.filter((a) => a.status === 'cancelled').length,
    completed: appointments.filter((a) => a.status === 'completed').length,
    today: appointments.filter(
      (a) => a.appointmentDate === todayDate && ['pending', 'confirmed'].includes(a.status)
    ).length
  });
}

export async function uploadPhoto(req, res) {
  if (!req.file) {
    throw createHttpError(400, 'Choose an image to upload');
  }

  const url = `/uploads/${req.file.filename}`;
  const [, updatedUser] = await Promise.all([
    Doctor.findOneAndUpdate({ userId: req.user._id }, { profileImage: url }),
    User.findByIdAndUpdate(req.user._id, { profileImage: url }, { new: true })
  ]);

  res.json({
    profileImage: url,
    user: updatedUser ? serializeUser(updatedUser) : serializeUser(req.user)
  });
}
