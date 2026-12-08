import mongoose, { Document, Schema } from 'mongoose';

export interface ISchedule extends Document {
  _id: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  workingDays: number[]; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  slotDuration: number; // minutes
  breakStart?: string; // HH:mm
  breakEnd?: string; // HH:mm
  blockedDates: string[]; // YYYY-MM-DD
  dailyAppointmentLimit: number;
  createdAt: Date;
  updatedAt: Date;
}

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const scheduleSchema = new Schema<ISchedule>(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: true,
      unique: true,
      index: true,
    },
    workingDays: {
      type: [Number],
      default: [1, 2, 3, 4, 5],
      validate: {
        validator: (days: number[]) =>
          days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
        message: 'Working days must be integers between 0 and 6',
      },
    },
    startTime: {
      type: String,
      required: true,
      default: '09:00',
      match: [timeRegex, 'startTime must be HH:mm'],
    },
    endTime: {
      type: String,
      required: true,
      default: '17:00',
      match: [timeRegex, 'endTime must be HH:mm'],
    },
    slotDuration: {
      type: Number,
      required: true,
      default: 30,
      min: 10,
      max: 120,
    },
    breakStart: {
      type: String,
      default: '13:00',
      validate: {
        validator: (v: string) => !v || timeRegex.test(v),
        message: 'breakStart must be HH:mm',
      },
    },
    breakEnd: {
      type: String,
      default: '14:00',
      validate: {
        validator: (v: string) => !v || timeRegex.test(v),
        message: 'breakEnd must be HH:mm',
      },
    },
    blockedDates: {
      type: [String],
      default: [],
    },
    dailyAppointmentLimit: {
      type: Number,
      default: 20,
      min: 1,
      max: 100,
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

export const Schedule = mongoose.model<ISchedule>('Schedule', scheduleSchema);

