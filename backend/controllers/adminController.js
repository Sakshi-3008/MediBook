import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { createHttpError, normalizeString, requireValidObjectId } from '../utils/validation.js';

export async function dashboard(req, res) {
  const [
    users,
    patients,
    doctors,
    pendingDoctors,
    approvedDoctors,
    rejectedDoctors,
    appointments,
    statusBreakdown
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'patient' }),
    Doctor.countDocuments(),
    Doctor.countDocuments({ approvalStatus: 'pending' }),
    Doctor.countDocuments({ approvalStatus: 'approved' }),
    Doctor.countDocuments({ approvalStatus: 'rejected' }),
    Appointment.countDocuments(),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  ]);

  const appointmentStatuses = {
    pending: 0,
    confirmed: 0,
    rejected: 0,
    cancelled: 0,
    completed: 0
  };
  for (const row of statusBreakdown) {
    if (Object.hasOwn(appointmentStatuses, row._id)) {
      appointmentStatuses[row._id] = row.count;
    }
  }

  res.json({
    users,
    patients,
    doctors,
    pendingDoctors,
    approvedDoctors,
    rejectedDoctors,
    appointments,
    appointmentStatuses
  });
}

export async function users(req, res) {
  const query = {};
  const role = normalizeString(req.query?.role);
  if (role && ['patient', 'doctor', 'admin'].includes(role)) {
    query.role = role;
  }

  let list = await User.find(query).select('-password').sort({ createdAt: -1 });
  const search = normalizeString(req.query?.search).toLowerCase();
  if (search) {
    list = list.filter(
      (u) => u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search)
    );
  }

  res.json({ users: list });
}

export async function toggleUserStatus(req, res) {
  requireValidObjectId(req.params.id, 'user');

  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw createHttpError(404, 'User not found');
  }
  if (user._id.equals(req.user._id)) {
    throw createHttpError(400, 'You cannot deactivate your own administrator account');
  }
  if (user.role === 'admin') {
    throw createHttpError(403, 'Administrator accounts cannot be deactivated here');
  }
  if (typeof req.body?.isActive !== 'boolean') {
    throw createHttpError(400, 'isActive must be a boolean');
  }

  user.isActive = req.body.isActive;
  await user.save();

  res.json({ user });
}

export async function doctors(req, res) {
  const query = {};
  const statusFilter = normalizeString(req.query?.status);
  if (statusFilter && ['pending', 'approved', 'rejected'].includes(statusFilter)) {
    query.approvalStatus = statusFilter;
  }

  const list = await Doctor.find(query)
    .populate('userId', 'name email phone profileImage isActive')
    .sort({ createdAt: -1 });

  const order = { pending: 0, approved: 1, rejected: 2 };
  list.sort((a, b) => (order[a.approvalStatus] ?? 9) - (order[b.approvalStatus] ?? 9));

  res.json({ doctors: list });
}

export async function toggle(req, res) {
  requireValidObjectId(req.params.id, 'doctor');

  const doctor = await Doctor.findById(req.params.id).populate(
    'userId',
    'name email phone profileImage isActive'
  );
  if (!doctor) {
    throw createHttpError(404, 'Doctor not found');
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const hasApproval = body.approvalStatus !== undefined;
  const hasActive = body.isActive !== undefined;

  if (!hasApproval && !hasActive) {
    throw createHttpError(400, 'Provide approvalStatus or isActive to update');
  }

  if (hasApproval) {
    if (!['approved', 'rejected', 'pending'].includes(body.approvalStatus)) {
      throw createHttpError(400, 'Invalid approval status');
    }
    doctor.approvalStatus = body.approvalStatus;
    await doctor.save();
  }

  if (hasActive) {
    if (typeof body.isActive !== 'boolean') {
      throw createHttpError(400, 'isActive must be a boolean');
    }
    if (!doctor.userId) {
      throw createHttpError(404, 'Doctor user account not found');
    }
    doctor.userId.isActive = body.isActive;
    await doctor.userId.save();
  }

  res.json({ doctor, active: doctor.userId?.isActive ?? false });
}

export async function appointments(req, res) {
  const query = {};
  const statusFilter = normalizeString(req.query?.status);
  if (statusFilter && ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'].includes(statusFilter)) {
    query.status = statusFilter;
  }

  const list = await Appointment.find(query)
    .populate('patientId', 'name email phone')
    .populate({
      path: 'doctorId',
      select: 'specialization consultationFee',
      populate: { path: 'userId', select: 'name email' }
    })
    .sort({ createdAt: -1 });

  res.json({ appointments: list });
}
