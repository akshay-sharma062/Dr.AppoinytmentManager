export type UserRole = 'PATIENT' | 'DOCTOR';

export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  profileImage?: string;
  doctorProfileId?: string;
}

export interface Doctor {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  profileImage?: string;
  specialization: string;
  qualification: string;
  experience: number;
  consultationFee: number;
  description: string;
  clinicAddress: string;
  availability: string;
  isActive: boolean;
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
}

export interface Schedule {
  _id?: string;
  doctorId: string;
  workingDays: number[];
  startTime: string;
  endTime: string;
  slotDuration: number;
  breakStart?: string;
  breakEnd?: string;
  blockedDates: string[];
  dailyAppointmentLimit: number;
}

export interface Appointment {
  _id: string;
  patientId:
    | string
    | {
        _id: string;
        name: string;
        email: string;
        phone: string;
        profileImage?: string;
      };
  doctorId:
    | string
    | {
        _id: string;
        specialization: string;
        qualification: string;
        consultationFee: number;
        clinicAddress: string;
        userId: {
          _id: string;
          name: string;
          email: string;
          phone: string;
          profileImage?: string;
        };
      };
  appointmentDate: string;
  startTime: string;
  endTime: string;
  reason: string;
  notes?: string;
  status: AppointmentStatus;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorAnalytics {
  summary: {
    total: number;
    today: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    rejected: number;
  };
  weeklyTrends: Array<{ date: string; total: number; completed: number; pending: number }>;
  monthlyTrends: Array<{ month: string; total: number; completed: number }>;
  statusDistribution: Array<{ name: string; value: number; color: string }>;
}

