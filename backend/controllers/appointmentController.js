import Appointment from '../models/Appointment.js';
import Availability from '../models/Availability.js';
import Doctor from '../models/Doctor.js';
import { futureSlotQuery, isFutureSlot } from '../utils/clinicTime.js';
import { createHttpError, requireValidObjectId } from '../utils/validation.js';

const TRANSITIONS = {
  pending: ['confirmed', 'rejected'],
  confirmed: ['completed']
};

export function canTransition(from, to) {
  return Boolean(TRANSITIONS[from]?.includes(to));
}

function populatePatientAppointment(query) {
  return query
    .populate('patientId', 'name email phone profileImage')
    .populate({
      path: 'doctorId',
      select: 'specialization qualification consultationFee clinicAddress profileImage',
      populate: { path: 'userId', select: 'name profileImage' }
    });
}

export async function book(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  requireValidObjectId(body.availabilityId, 'appointment slot');

  if (body.reason !== undefined && typeof body.reason !== 'string') {
    throw createHttpError(400, 'Appointment reason must be text');
  }
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';

  const slot = await Availability.findOneAndUpdate(
    {
      _id: body.availabilityId,
      isBooked: false,
      isActive: true,
      ...futureSlotQuery()
    },
    { $set: { isBooked: true } },
    { new: true }
  );

  if (!slot) {
    const existing = await Availability.findById(body.availabilityId);
    if (!existing || !existing.isActive) {
      throw createHttpError(404, 'Appointment slot not found');
    }
    if (!isFutureSlot(existing.date, existing.startTime)) {
      throw createHttpError(400, 'Past appointment slots cannot be booked');
    }
    throw createHttpError(409, 'This slot is no longer available');
  }

  try {
    const doctor = await Doctor.findOne({
      _id: slot.doctorId,
      approvalStatus: 'approved'
    }).populate('userId', 'isActive');

    if (!doctor || !doctor.userId?.isActive) {
      throw createHttpError(400, 'Doctor is not approved for bookings');
    }
    if (doctor.userId._id.equals(req.user._id)) {
      throw createHttpError(400, 'You cannot book an appointment with yourself');
    }

    const created = await Appointment.create({
      patientId: req.user._id,
      doctorId: slot.doctorId,
      availabilityId: slot._id,
      appointmentDate: slot.date,
      appointmentTime: slot.startTime,
      endTime: slot.endTime,
      reason
    });

    const appointment = await populatePatientAppointment(Appointment.findById(created._id));
    res.status(201).json({ appointment });
  } catch (error) {
    await Availability.updateOne({ _id: slot._id }, { $set: { isBooked: false } });
    throw error;
  }
}

export async function mine(req, res) {
  const appointments = await populatePatientAppointment(
    Appointment.find({ patientId: req.user._id })
  ).sort({ appointmentDate: -1, appointmentTime: -1 });

  res.json({ appointments });
}

export async function doctorAppointments(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found');
  }

  const appointments = await populatePatientAppointment(
    Appointment.find({ doctorId: doctor._id })
  ).sort({ appointmentDate: 1, appointmentTime: 1 });

  res.json({ appointments });
}

export async function status(req, res) {
  requireValidObjectId(req.params.id, 'appointment');

  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found');
  }

  const nextStatus = req.body?.status;
  if (!['confirmed', 'rejected', 'completed'].includes(nextStatus)) {
    throw createHttpError(400, 'Invalid appointment status');
  }

  const current = await Appointment.findById(req.params.id);
  if (!current) {
    throw createHttpError(404, 'Appointment not found');
  }
  if (!current.doctorId.equals(doctor._id)) {
    throw createHttpError(403, 'You can only manage your own appointments');
  }
  if (!canTransition(current.status, nextStatus)) {
    throw createHttpError(400, `Cannot change appointment from ${current.status} to ${nextStatus}`);
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: current._id, doctorId: doctor._id, status: current.status },
    { $set: { status: nextStatus } },
    { new: true }
  );

  if (!updated) {
    throw createHttpError(409, 'Appointment status changed; refresh and try again');
  }

  if (nextStatus === 'rejected' && isFutureSlot(updated.appointmentDate, updated.appointmentTime)) {
    await Availability.updateOne(
      { _id: updated.availabilityId, isActive: true },
      { $set: { isBooked: false } }
    );
  }

  const appointment = await populatePatientAppointment(Appointment.findById(updated._id));
  res.json({ appointment });
}

export async function cancel(req, res) {
  requireValidObjectId(req.params.id, 'appointment');

  const current = await Appointment.findById(req.params.id);
  if (!current) {
    throw createHttpError(404, 'Appointment not found');
  }
  if (!current.patientId.equals(req.user._id)) {
    throw createHttpError(403, 'You can only cancel your own appointments');
  }
  if (!['pending', 'confirmed'].includes(current.status)) {
    throw createHttpError(400, `A ${current.status} appointment cannot be cancelled`);
  }
  if (!isFutureSlot(current.appointmentDate, current.appointmentTime)) {
    throw createHttpError(400, 'Past appointments cannot be cancelled');
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: current._id, patientId: req.user._id, status: current.status },
    { $set: { status: 'cancelled' } },
    { new: true }
  );

  if (!updated) {
    throw createHttpError(409, 'Appointment status changed; refresh and try again');
  }

  await Availability.updateOne(
    { _id: updated.availabilityId, isActive: true },
    { $set: { isBooked: false } }
  );

  const appointment = await populatePatientAppointment(Appointment.findById(updated._id));
  res.json({ appointment });
}
