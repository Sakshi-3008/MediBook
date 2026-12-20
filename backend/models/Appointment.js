import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    availabilityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Availability', required: true },
    appointmentDate: { type: String, required: true },
    appointmentTime: { type: String, required: true },
    endTime: { type: String, required: true },
    reason: { type: String, trim: true, maxLength: 500, default: '' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'],
      default: 'pending'
    }
  },
  { timestamps: true }
);

// Enforce at most one active (pending/confirmed) appointment per availability slot
appointmentSchema.index(
  { availabilityId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } } }
);
appointmentSchema.index({ patientId: 1, appointmentDate: -1, appointmentTime: -1 });
appointmentSchema.index({ doctorId: 1, appointmentDate: 1, appointmentTime: 1 });
appointmentSchema.index({ status: 1 });

export default mongoose.model('Appointment', appointmentSchema);
