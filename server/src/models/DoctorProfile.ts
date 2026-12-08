import mongoose, { Document, Schema } from 'mongoose';

export interface IDoctorProfile extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  specialization: string;
  qualification: string;
  experience: number;
  consultationFee: number;
  description: string;
  clinicAddress: string;
  availability: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const doctorProfileSchema = new Schema<IDoctorProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    qualification: {
      type: String,
      required: true,
      trim: true,
    },
    experience: {
      type: Number,
      required: true,
      min: 0,
      max: 70,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    clinicAddress: {
      type: String,
      required: true,
      trim: true,
    },
    availability: {
      type: String,
      default: 'Mon - Fri, 09:00 AM - 05:00 PM',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const obj = ret as Record<string, unknown>;
        delete obj.__v;
        return obj;
      },
    },
  }
);

export const DoctorProfile = mongoose.model<IDoctorProfile>('DoctorProfile', doctorProfileSchema);

