import mongoose from 'mongoose';

const availabilitySchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    slotDuration: { type: Number, default: 30, min: 10, max: 240 },
    isBooked: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Partial unique index allows doctors to re-add a time slot after removing an unused one
availabilitySchema.index(
  { doctorId: 1, date: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);
availabilitySchema.index({ doctorId: 1, isActive: 1, isBooked: 1, date: 1, startTime: 1 });

export default mongoose.model('Availability', availabilitySchema);
