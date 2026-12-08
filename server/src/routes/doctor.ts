import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { Appointment, AppointmentStatus } from '../models/Appointment.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { Schedule } from '../models/Schedule.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { getNowInClinicTimezone, timeToMinutes } from '../utils/timezone.js';

const router = Router();

// Strictly protect ALL doctor endpoints
router.use(authenticate, requireRole('DOCTOR'));

function ensureDoctorProfile(req: AuthenticatedRequest): string {
  if (!req.user?.doctorProfileId) {
    throw new AppError(403, 'Doctor profile not associated with this account', 'FORBIDDEN');
  }
  return req.user.doctorProfileId;
}

const updateStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'REJECTED', 'COMPLETED', 'CANCELLED']),
  cancellationReason: z.string().trim().max(500).optional(),
});

const updateScheduleSchema = z
  .object({
    workingDays: z.array(z.number().int().min(0).max(6)).min(1, 'Select at least one working day'),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
    slotDuration: z.number().int().min(10).max(120),
    breakStart: z
      .string()
      .regex(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .optional()
      .or(z.literal('')),
    breakEnd: z
      .string()
      .regex(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .optional()
      .or(z.literal('')),
    blockedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([]),
    dailyAppointmentLimit: z.number().int().min(1).max(100),
  })
  .refine((data) => timeToMinutes(data.startTime) < timeToMinutes(data.endTime), {
    message: 'Start time must be before end time',
    path: ['endTime'],
  })
  .refine(
    (data) => {
      if (!data.breakStart && !data.breakEnd) return true;
      if (!data.breakStart || !data.breakEnd) return false;
      return timeToMinutes(data.breakStart) < timeToMinutes(data.breakEnd);
    },
    {
      message: 'Break start must be before break end',
      path: ['breakEnd'],
    }
  );

const updateDoctorProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  profileImage: z.string().trim().max(500).optional(),
  specialization: z.string().trim().min(2).max(100).optional(),
  qualification: z.string().trim().min(2).max(200).optional(),
  experience: z.number().int().min(0).max(70).optional(),
  consultationFee: z.number().min(0).max(100000).optional(),
  description: z.string().trim().max(2000).optional(),
  clinicAddress: z.string().trim().min(3).max(300).optional(),
  availability: z.string().trim().max(200).optional(),
});

// Analytics endpoint for doctor dashboard
router.get('/analytics', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const doctorId = ensureDoctorProfile(req);
    const { dateStr: today } = getNowInClinicTimezone();

    const appointments = await Appointment.find({ doctorId }).lean();

    const statusCounts: Record<AppointmentStatus, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      REJECTED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    let todayAppointments = 0;
    for (const appt of appointments) {
      statusCounts[appt.status] = (statusCounts[appt.status] || 0) + 1;
      if (appt.appointmentDate === today && appt.status !== 'CANCELLED' && appt.status !== 'REJECTED') {
        todayAppointments++;
      }
    }

    // Weekly trends (last 7 days + next 0 days, or centered around today)
    const weeklyMap = new Map<string, { date: string; total: number; completed: number; pending: number }>();
    const baseDate = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      weeklyMap.set(key, {
        date: d.toLocaleDateString('en-US', { weekday: 'short' }),
        total: 0,
        completed: 0,
        pending: 0,
      });
    }

    // Monthly trends (last 6 months)
    const monthlyMap = new Map<string, { month: string; total: number; completed: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, {
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        total: 0,
        completed: 0,
      });
    }

    for (const appt of appointments) {
      const weekEntry = weeklyMap.get(appt.appointmentDate);
      if (weekEntry) {
        weekEntry.total++;
        if (appt.status === 'COMPLETED') weekEntry.completed++;
        if (appt.status === 'PENDING') weekEntry.pending++;
      }

      const monthKey = appt.appointmentDate.slice(0, 7);
      const monthEntry = monthlyMap.get(monthKey);
      if (monthEntry) {
        monthEntry.total++;
        if (appt.status === 'COMPLETED') monthEntry.completed++;
      }
    }

    const statusDistribution = [
      { name: 'Pending', value: statusCounts.PENDING, color: '#f59e0b' },
      { name: 'Confirmed', value: statusCounts.CONFIRMED, color: '#0d9488' },
      { name: 'Completed', value: statusCounts.COMPLETED, color: '#16a34a' },
      { name: 'Cancelled', value: statusCounts.CANCELLED, color: '#ef4444' },
      { name: 'Rejected', value: statusCounts.REJECTED, color: '#64748b' },
    ];

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total: appointments.length,
          today: todayAppointments,
          pending: statusCounts.PENDING,
          confirmed: statusCounts.CONFIRMED,
          completed: statusCounts.COMPLETED,
          cancelled: statusCounts.CANCELLED,
          rejected: statusCounts.REJECTED,
        },
        weeklyTrends: Array.from(weeklyMap.values()),
        monthlyTrends: Array.from(monthlyMap.values()),
        statusDistribution,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/appointments', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const doctorId = ensureDoctorProfile(req);
    const {
      search = '',
      status = 'ALL',
      date = '',
      sortBy = 'appointmentDate',
      sortOrder = 'desc',
      page = '1',
      limit = '10',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = { doctorId };
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (date) {
      filter.appointmentDate = date;
    }

    const sortDir = sortOrder === 'asc' ? 1 : -1;
    const allowedSortFields = new Set(['appointmentDate', 'createdAt', 'status']);
    const sortField = allowedSortFields.has(sortBy) ? sortBy : 'appointmentDate';

    const allAppointments = await Appointment.find(filter)
      .populate('patientId', 'name email phone profileImage')
      .sort({ [sortField]: sortDir, startTime: sortDir })
      .lean();

    const searchLower = search.trim().toLowerCase();
    const filtered = searchLower
      ? allAppointments.filter((a) => {
          const patient = a.patientId as unknown as {
            name?: string;
            email?: string;
            phone?: string;
          } | null;
          return (
            (patient?.name || '').toLowerCase().includes(searchLower) ||
            (patient?.email || '').toLowerCase().includes(searchLower) ||
            (patient?.phone || '').toLowerCase().includes(searchLower) ||
            a.reason.toLowerCase().includes(searchLower)
          );
        })
      : allAppointments;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
    const total = filtered.length;
    const paginated = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.status(200).json({
      success: true,
      data: {
        appointments: paginated,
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

router.get('/appointments/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const doctorId = ensureDoctorProfile(req);
    const appointment = await Appointment.findById(req.params.id)
      .populate('patientId', 'name email phone profileImage')
      .lean();

    if (!appointment) {
      return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
    }

    if (appointment.doctorId.toString() !== doctorId) {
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
  '/appointments/:id/status',
  validateBody(updateStatusSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const doctorId = ensureDoctorProfile(req);
      const { status: nextStatus, cancellationReason } = req.body as {
        status: 'CONFIRMED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
        cancellationReason?: string;
      };

      const appointment = await Appointment.findById(req.params.id);
      if (!appointment) {
        return next(new AppError(404, 'Appointment not found', 'NOT_FOUND'));
      }

      if (appointment.doctorId.toString() !== doctorId) {
        return next(
          new AppError(403, 'You are not authorized to manage this appointment', 'FORBIDDEN')
        );
      }

      if (appointment.status === 'COMPLETED') {
        return next(
          new AppError(400, 'Completed appointments cannot be modified or cancelled', 'INVALID_STATUS_TRANSITION')
        );
      }

      if (appointment.status === 'CANCELLED' || appointment.status === 'REJECTED') {
        return next(
          new AppError(
            400,
            `Cannot change status of an already ${appointment.status.toLowerCase()} appointment`,
            'INVALID_STATUS_TRANSITION'
          )
        );
      }

      if (nextStatus === 'CONFIRMED') {
        // Ensure no overlapping confirmed appointment exists
        const overlap = await Appointment.findOne({
          _id: { $ne: appointment._id },
          doctorId: appointment.doctorId,
          appointmentDate: appointment.appointmentDate,
          startTime: appointment.startTime,
          status: { $in: ['CONFIRMED', 'COMPLETED'] },
        }).lean();

        if (overlap) {
          return next(
            new AppError(409, 'Another confirmed appointment occupies this slot', 'SLOT_CONFLICT')
          );
        }
      }

      appointment.status = nextStatus;
      if (nextStatus === 'CANCELLED' || nextStatus === 'REJECTED') {
        appointment.cancellationReason =
          cancellationReason || `Marked as ${nextStatus.toLowerCase()} by doctor`;
      }
      await appointment.save();

      const updated = await Appointment.findById(appointment._id)
        .populate('patientId', 'name email phone profileImage')
        .lean();

      res.status(200).json({
        success: true,
        data: { appointment: updated },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/patients', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const doctorId = ensureDoctorProfile(req);
    const { search = '' } = req.query as { search?: string };

    // Only aggregate patients from appointments belonging to THIS doctor
    const appointments = await Appointment.find({ doctorId })
      .populate('patientId', 'name email phone profileImage createdAt')
      .sort({ appointmentDate: -1, startTime: -1 })
      .lean();

    const patientMap = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        phone: string;
        profileImage: string;
        totalAppointments: number;
        lastVisitDate: string;
        appointments: Array<{
          id: string;
          appointmentDate: string;
          startTime: string;
          endTime: string;
          reason: string;
          status: AppointmentStatus;
        }>;
      }
    >();

    for (const appt of appointments) {
      const p = appt.patientId as unknown as {
        _id: string;
        name: string;
        email: string;
        phone: string;
        profileImage?: string;
      } | null;
      if (!p) continue;

      const pid = p._id.toString();
      if (!patientMap.has(pid)) {
        patientMap.set(pid, {
          id: pid,
          name: p.name,
          email: p.email,
          phone: p.phone,
          profileImage: p.profileImage || '',
          totalAppointments: 0,
          lastVisitDate: appt.appointmentDate,
          appointments: [],
        });
      }

      const entry = patientMap.get(pid)!;
      entry.totalAppointments++;
      if (appt.appointmentDate > entry.lastVisitDate) {
        entry.lastVisitDate = appt.appointmentDate;
      }
      entry.appointments.push({
        id: appt._id.toString(),
        appointmentDate: appt.appointmentDate,
        startTime: appt.startTime,
        endTime: appt.endTime,
        reason: appt.reason,
        status: appt.status,
      });
    }

    const searchLower = search.trim().toLowerCase();
    const patients = Array.from(patientMap.values()).filter((p) => {
      if (!searchLower) return true;
      return (
        p.name.toLowerCase().includes(searchLower) ||
        p.email.toLowerCase().includes(searchLower) ||
        p.phone.toLowerCase().includes(searchLower)
      );
    });

    res.status(200).json({
      success: true,
      data: { patients },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/schedule', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const doctorId = ensureDoctorProfile(req);
    let schedule = await Schedule.findOne({ doctorId });
    if (!schedule) {
      schedule = await Schedule.create({ doctorId });
    }
    res.status(200).json({
      success: true,
      data: { schedule: schedule.toJSON() },
    });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/schedule',
  validateBody(updateScheduleSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const doctorId = ensureDoctorProfile(req);
      const schedule = await Schedule.findOneAndUpdate(
        { doctorId },
        { $set: req.body },
        { new: true, upsert: true, runValidators: true }
      ).lean();

      res.status(200).json({
        success: true,
        data: { schedule },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/profile', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const doctorId = ensureDoctorProfile(req);
    const doctor = await DoctorProfile.findById(doctorId)
      .populate('userId', 'name email phone profileImage')
      .lean();

    if (!doctor) {
      return next(new AppError(404, 'Doctor profile not found', 'NOT_FOUND'));
    }

    res.status(200).json({
      success: true,
      data: { doctor },
    });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/profile',
  validateBody(updateDoctorProfileSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const doctorId = ensureDoctorProfile(req);
      const { name, phone, profileImage, ...doctorUpdates } = req.body;

      const userUpdates: Record<string, string> = {};
      if (name !== undefined) userUpdates.name = name;
      if (phone !== undefined) userUpdates.phone = phone;
      if (profileImage !== undefined) userUpdates.profileImage = profileImage;

      if (Object.keys(userUpdates).length > 0) {
        await User.findByIdAndUpdate(req.user!.id, { $set: userUpdates }, { runValidators: true });
      }

      const doctor = await DoctorProfile.findByIdAndUpdate(
        doctorId,
        { $set: doctorUpdates },
        { new: true, runValidators: true }
      )
        .populate('userId', 'name email phone profileImage')
        .lean();

      res.status(200).json({
        success: true,
        data: { doctor },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
