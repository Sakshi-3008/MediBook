import Appointment from '../models/Appointment.js';
import Availability from '../models/Availability.js';
import Doctor from '../models/Doctor.js';
import { futureSlotQuery, isFutureSlot, isValidCalendarDate } from '../utils/clinicTime.js';
import { createHttpError, requireValidObjectId } from '../utils/validation.js';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function add(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found');
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { date, startTime, endTime, slotDuration = 30 } = body;

  if (
    !isValidCalendarDate(date) ||
    typeof startTime !== 'string' ||
    typeof endTime !== 'string' ||
    !TIME_RE.test(startTime) ||
    !TIME_RE.test(endTime) ||
    endTime <= startTime ||
    !isFutureSlot(date, startTime)
  ) {
    throw createHttpError(400, 'Choose a valid future date and time range');
  }

  const duration = Number(slotDuration);
  if (!Number.isInteger(duration) || duration < 10 || duration > 240) {
    throw createHttpError(400, 'Slot duration must be between 10 and 240 minutes');
  }

  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const begin = sh * 60 + sm;
  const finish = eh * 60 + em;

  if (finish - begin < duration) {
    throw createHttpError(400, 'The time range must fit at least one slot');
  }

  const fmt = (value) => String(value).padStart(2, '0');
  const items = [];
  for (let t = begin; t + duration <= finish; t += duration) {
    items.push({
      doctorId: doctor._id,
      date,
      startTime: `${fmt(Math.floor(t / 60))}:${fmt(t % 60)}`,
      endTime: `${fmt(Math.floor((t + duration) / 60))}:${fmt((t + duration) % 60)}`,
      slotDuration: duration
    });
  }

  const existing = await Availability.find({ doctorId: doctor._id, date, isActive: true });
  const hasOverlap = existing.some((old) =>
    items.some((next) => next.startTime < old.endTime && next.endTime > old.startTime)
  );
  if (hasOverlap) {
    throw createHttpError(409, 'This availability overlaps an existing slot');
  }

  try {
    const slots = await Availability.insertMany(items);
    res.status(201).json({
      slots,
      added: slots.length,
      message: `${slots.length} availability slot${slots.length === 1 ? '' : 's'} added`
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createHttpError(409, 'Availability already exists for this time');
    }
    throw error;
  }
}

export async function byDoctor(req, res) {
  requireValidObjectId(req.params.doctorId, 'doctor');

  const doctor = await Doctor.findOne({
    _id: req.params.doctorId,
    approvalStatus: 'approved'
  }).populate('userId', 'isActive');

  if (!doctor?.userId?.isActive) {
    throw createHttpError(404, 'Doctor not found');
  }

  const slots = await Availability.find({
    doctorId: doctor._id,
    isActive: true,
    isBooked: false,
    ...futureSlotQuery()
  }).sort({ date: 1, startTime: 1 });

  res.json({ availability: slots });
}

export async function mine(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found');
  }

  const slots = await Availability.find({
    doctorId: doctor._id,
    isActive: true,
    ...futureSlotQuery()
  }).sort({ date: 1, startTime: 1 });

  const bookedSlotIds = slots.filter((slot) => slot.isBooked).map((slot) => slot._id);
  const activeAppointments = bookedSlotIds.length
    ? await Appointment.find({
        availabilityId: { $in: bookedSlotIds },
        status: { $in: ['pending', 'confirmed'] }
      }).populate('patientId', 'name phone')
    : [];

  const apptMap = new Map(activeAppointments.map((appt) => [String(appt.availabilityId), appt]));
  const enriched = slots.map((slot) => {
    const appt = apptMap.get(String(slot._id));
    return {
      ...slot.toObject(),
      appointment: appt
        ? {
            _id: appt._id,
            status: appt.status,
            reason: appt.reason,
            patientName: appt.patientId?.name || 'Patient',
            patientPhone: appt.patientId?.phone || ''
          }
        : null
    };
  });

  res.json({ availability: enriched });
}

export async function remove(req, res) {
  requireValidObjectId(req.params.id, 'availability slot');

  const doctor = await Doctor.findOne({ userId: req.user._id });
  const slot = await Availability.findOne({ _id: req.params.id, isActive: true });

  if (!slot) {
    throw createHttpError(404, 'Slot not found');
  }
  if (!doctor || !slot.doctorId.equals(doctor._id)) {
    throw createHttpError(403, 'You can only remove your own availability slots');
  }

  const hasActiveAppointment = await Appointment.exists({
    availabilityId: slot._id,
    status: { $in: ['pending', 'confirmed'] }
  });

  if (slot.isBooked || hasActiveAppointment) {
    throw createHttpError(409, 'This slot has an active appointment and cannot be removed');
  }

  slot.isActive = false;
  await slot.save();

  res.json({ message: 'Availability slot removed' });
}
