import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialization: { type: String, trim: true, default: 'General Physician', maxLength: 100 },
    qualification: { type: String, trim: true, default: 'MBBS', maxLength: 120 },
    experience: { type: Number, min: 0, max: 80, default: 0 },
    consultationFee: { type: Number, min: 0, max: 100000, default: 500 },
    bio: { type: String, trim: true, maxLength: 2000, default: '' },
    profileImage: { type: String, trim: true, default: '' },
    clinicAddress: { type: String, trim: true, maxLength: 300, default: '' },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  },
  { timestamps: true }
);

doctorSchema.index({ approvalStatus: 1, specialization: 1 });
doctorSchema.index({ experience: -1 });
doctorSchema.index({ consultationFee: 1 });

export default mongoose.model('Doctor', doctorSchema);
