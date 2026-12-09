import mongoose, { Document, Schema } from 'mongoose';

export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PAID';
export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING';

export const ACTIVE_SLOT_STATUSES: AppointmentStatus[] = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
];

export interface IAppointment extends Document {
  _id: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  appointmentDate: string; // YYYY-MM-DD in clinic timezone
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  reason: string;
  notes?: string;
  status: AppointmentStatus;
  cancellationReason?: string;
  paymentStatus: PaymentStatus;
  paymentAmount: number;
  paymentMethod?: PaymentMethod;
  paymentId?: string;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: true,
      index: true,
    },
    appointmentDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'appointmentDate must be YYYY-MM-DD'],
      index: true,
    },
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'startTime must be HH:mm'],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'endTime must be HH:mm'],
    },
    reason: {
      type: String,
      required: [true, 'Reason for visit is required'],
      trim: true,
      minlength: 3,
      maxlength: 500,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'REJECTED', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
      required: true,
      index: true,
    },
    cancellationReason: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PAID'],
      default: 'UNPAID',
      required: true,
    },
    paymentAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'CARD', 'NETBANKING'],
    },
    paymentId: {
      type: String,
      trim: true,
    },
    paidAt: {
      type: Date,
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

// Atomic slot reservation: only one active (PENDING, CONFIRMED, COMPLETED) appointment
// can exist for a given doctor, date, and startTime. CANCELLED / REJECTED release the slot.
appointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['PENDING', 'CONFIRMED', 'COMPLETED'] },
    },
  }
);

appointmentSchema.index({ patientId: 1, appointmentDate: -1, startTime: -1 });
appointmentSchema.index({ doctorId: 1, appointmentDate: -1, startTime: -1 });

export const Appointment = mongoose.model<IAppointment>('Appointment', appointmentSchema);

