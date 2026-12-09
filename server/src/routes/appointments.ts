import crypto from 'crypto';
import mongoose from 'mongoose';
import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { Schedule } from '../models/Schedule.js';
import { User } from '../models/User.js';
import { ACTIVE_SLOT_STATUSES, Appointment, PaymentMethod } from '../models/Appointment.js';
import { AppError } from '../utils/errors.js';
import { generateScheduleSlots, isPastDateTime } from '../utils/timezone.js';

const router = Router();

const createAppointmentSchema = z.object({
  doctorId: z.string().min(1, 'Doctor is required'),
  appointmentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Appointment date must be YYYY-MM-DD'),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be HH:mm'),
  reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(500),
  notes: z.string().trim().max(1000).optional().default(''),
});

const createGuestAppointmentSchema = createAppointmentSchema.extend({
  patientName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  patientEmail: z.string().trim().email('Valid email is required').toLowerCase(),
  patientPhone: z.string().trim().min(7, 'Valid phone number is required').max(20),
});

const payAppointmentSchema = z.object({
  paymentMethod: z.enum(['UPI', 'CARD', 'NETBANKING']),
});

async function bookAppointmentForPatient(params: {
  patientId: string | mongoose.Types.ObjectId;
  doctorId: string;
  appointmentDate: string;
  startTime: string;
  reason: string;
  notes: string;
}) {
  const { patientId, doctorId, appointmentDate, startTime, reason, notes } = params;

  if (isPastDateTime(appointmentDate, startTime)) {
    throw new AppError(400, 'Cannot book an appointment in the past', 'PAST_APPOINTMENT');
  }

  const doctor = await DoctorProfile.findById(doctorId).lean();
  if (!doctor || !doctor.isActive) {
    throw new AppError(404, 'Doctor not found or inactive', 'DOCTOR_NOT_FOUND');
  }

  const schedule = await Schedule.findOne({ doctorId: doctor._id }).lean();
  if (!schedule) {
    throw new AppError(400, 'Doctor schedule is not configured', 'SCHEDULE_UNAVAILABLE');
  }

  const validSlots = generateScheduleSlots(schedule, appointmentDate);
  const matchedSlot = validSlots.find((s) => s.startTime === startTime);
  if (!matchedSlot) {
    throw new AppError(
      400,
      'Selected time slot is outside the doctor’s available schedule',
      'INVALID_SLOT'
    );
  }

  const activeCount = await Appointment.countDocuments({
    doctorId: doctor._id,
    appointmentDate,
    status: { $in: ACTIVE_SLOT_STATUSES },
  });

  if (activeCount >= schedule.dailyAppointmentLimit) {
    throw new AppError(
      409,
      'Doctor has reached the daily appointment limit for this date',
      'DAILY_LIMIT_REACHED'
    );
  }

  const existingSlot = await Appointment.findOne({
    doctorId: doctor._id,
    appointmentDate,
    startTime,
    status: { $in: ACTIVE_SLOT_STATUSES },
  }).lean();

  if (existingSlot) {
    throw new AppError(
      409,
      'This time slot is already booked. Please choose another slot.',
      'SLOT_ALREADY_BOOKED'
    );
  }

  const appointment = await Appointment.create({
    patientId,
    doctorId: doctor._id,
    appointmentDate,
    startTime: matchedSlot.startTime,
    endTime: matchedSlot.endTime,
    reason,
    notes,
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    paymentAmount: doctor.consultationFee,
  });

  return Appointment.findById(appointment._id)
    .populate({
      path: 'doctorId',
      populate: { path: 'userId', select: 'name email phone profileImage' },
    })
    .lean();
}

// Public guest booking (no login required)
router.post(
  '/guest',
  validateBody(createGuestAppointmentSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        doctorId,
        appointmentDate,
        startTime,
        reason,
        notes,
        patientName,
        patientEmail,
        patientPhone,
      } = req.body;

      let patient = await User.findOne({ email: patientEmail });
      if (patient && patient.role !== 'PATIENT') {
        return next(
          new AppError(
            409,
            'This email is registered as a doctor account. Please use a patient email.',
            'EMAIL_ROLE_CONFLICT'
          )
        );
      }

      if (!patient) {
        patient = await User.create({
          name: patientName,
          email: patientEmail,
          phone: patientPhone,
          password: crypto.randomBytes(24).toString('hex'),
          role: 'PATIENT',
        });
      }

      const populated = await bookAppointmentForPatient({
        patientId: patient._id,
        doctorId,
        appointmentDate,
        startTime,
        reason,
        notes,
      });

      res.status(201).json({
        success: true,
        data: { appointment: populated },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Public payment summary for checkout page
router.get('/payment/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
    }

    const appointment = await Appointment.findById(id)
      .populate('patientId', 'name email phone')
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name profileImage' },
      })
      .lean();

    if (!appointment) {
      return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
    }

    const doctorDoc = appointment.doctorId as unknown as {
      _id: string;
      specialization: string;
      qualification: string;
      consultationFee: number;
      clinicAddress: string;
      userId?: { name?: string; profileImage?: string };
    } | null;
    const patientDoc = appointment.patientId as unknown as {
      name?: string;
      email?: string;
      phone?: string;
    } | null;

    res.status(200).json({
      success: true,
      data: {
        payment: {
          appointmentId: appointment._id,
          appointmentDate: appointment.appointmentDate,
          startTime: appointment.startTime,
          endTime: appointment.endTime,
          reason: appointment.reason,
          status: appointment.status,
          paymentStatus: appointment.paymentStatus || 'UNPAID',
          paymentAmount: appointment.paymentAmount || doctorDoc?.consultationFee || 0,
          paymentMethod: appointment.paymentMethod || null,
          paymentId: appointment.paymentId || null,
          paidAt: appointment.paidAt || null,
          patientName: patientDoc?.name || 'Guest Patient',
          patientEmail: patientDoc?.email || '',
          doctorName: doctorDoc?.userId?.name || 'Doctor',
          doctorSpecialization: doctorDoc?.specialization || '',
          doctorImage: doctorDoc?.userId?.profileImage || '',
          clinicAddress: doctorDoc?.clinicAddress || '',
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// Public payment completion endpoint
router.post(
  '/payment/:id/pay',
  validateBody(payAppointmentSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
      }

      const appointment = await Appointment.findById(id);
      if (!appointment) {
        return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
      }

      if (appointment.status === 'CANCELLED' || appointment.status === 'REJECTED') {
        return next(
          new AppError(400, 'Cannot pay for a cancelled or rejected appointment', 'INVALID_STATUS')
        );
      }

      if (appointment.paymentStatus !== 'PAID') {
        const doctor = await DoctorProfile.findById(appointment.doctorId).lean();
        appointment.paymentStatus = 'PAID';
        appointment.paymentAmount = appointment.paymentAmount || doctor?.consultationFee || 0;
        appointment.paymentMethod = req.body.paymentMethod as PaymentMethod;
        appointment.paymentId = `PAY-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
        appointment.paidAt = new Date();
        await appointment.save();
      }

      res.status(200).json({
        success: true,
        data: {
          paymentStatus: appointment.paymentStatus,
          paymentMethod: appointment.paymentMethod,
          paymentId: appointment.paymentId,
          paymentAmount: appointment.paymentAmount,
          paidAt: appointment.paidAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// All patient appointment routes below require authentication and PATIENT role
router.use(authenticate, requireRole('PATIENT'));

const cancelAppointmentSchema = z.object({
  cancellationReason: z.string().trim().max(500).optional().default('Cancelled by patient'),
});

router.post(
  '/',
  validateBody(createAppointmentSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { doctorId, appointmentDate, startTime, reason, notes } = req.body;
      const populated = await bookAppointmentForPatient({
        patientId: req.user!.id,
        doctorId,
        appointmentDate,
        startTime,
        reason,
        notes,
      });

      res.status(201).json({
        success: true,
        data: { appointment: populated },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/my', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { status, page = '1', limit = '20' } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = { patientId: req.user!.id };

    if (status && status !== 'ALL') {
      filter.status = status;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate({
          path: 'doctorId',
          populate: { path: 'userId', select: 'name email phone profileImage' },
        })
        .sort({ appointmentDate: -1, startTime: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        appointments,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name email phone profileImage' },
      })
      .lean();

    if (!appointment) {
      return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
    }

    if (appointment.patientId.toString() !== req.user!.id) {
      return next(
        new AppError(403, 'You are not authorized to view this appointment', 'FORBIDDEN')
      );
    }

    res.status(200).json({
      success: true,
      data: { appointment },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/cancel',
  validateBody(cancelAppointmentSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const appointment = await Appointment.findById(req.params.id);
      if (!appointment) {
        return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
      }

      if (appointment.patientId.toString() !== req.user!.id) {
        return next(
          new AppError(403, 'You are not authorized to cancel this appointment', 'FORBIDDEN')
        );
      }

      if (appointment.status === 'COMPLETED') {
        return next(
          new AppError(400, 'Completed appointments cannot be cancelled', 'CANNOT_CANCEL_COMPLETED')
        );
      }

      if (appointment.status === 'CANCELLED' || appointment.status === 'REJECTED') {
        return next(
          new AppError(
            400,
            `Appointment is already ${appointment.status.toLowerCase()}`,
            'INVALID_STATUS_TRANSITION'
          )
        );
      }

      appointment.status = 'CANCELLED';
      appointment.cancellationReason = req.body.cancellationReason || 'Cancelled by patient';
      await appointment.save();

      res.status(200).json({
        success: true,
        data: { appointment },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

