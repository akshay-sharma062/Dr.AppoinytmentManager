import { Router, Request, Response, NextFunction } from 'express';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { Schedule } from '../models/Schedule.js';
import { ACTIVE_SLOT_STATUSES, Appointment } from '../models/Appointment.js';
import { AppError } from '../utils/errors.js';
import { generateScheduleSlots, getNowInClinicTimezone, isPastDate } from '../utils/timezone.js';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      search = '',
      specialization = '',
      minExperience,
      maxFee,
      availableToday,
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = { isActive: true };

    if (specialization && specialization !== 'ALL') {
      filter.specialization = new RegExp(`^${specialization.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }
    if (minExperience && !Number.isNaN(Number(minExperience))) {
      filter.experience = { $gte: Number(minExperience) };
    }
    if (maxFee && !Number.isNaN(Number(maxFee))) {
      filter.consultationFee = { $lte: Number(maxFee) };
    }

    const doctors = await DoctorProfile.find(filter)
      .populate('userId', 'name email phone profileImage')
      .sort({ experience: -1, createdAt: -1 })
      .lean();

    const searchLower = search.trim().toLowerCase();
    let filtered = doctors.filter((doc) => {
      const user = doc.userId as unknown as { name?: string; email?: string; phone?: string; profileImage?: string } | null;
      if (!user) return false;
      if (!searchLower) return true;
      return (
        (user.name || '').toLowerCase().includes(searchLower) ||
        doc.specialization.toLowerCase().includes(searchLower) ||
        doc.qualification.toLowerCase().includes(searchLower) ||
        doc.clinicAddress.toLowerCase().includes(searchLower)
      );
    });

    if (availableToday === 'true') {
      const { dateStr: today } = getNowInClinicTimezone();
      const schedules = await Schedule.find({
        doctorId: { $in: filtered.map((d) => d._id) },
      }).lean();
      const scheduleMap = new Map(schedules.map((s) => [s.doctorId.toString(), s]));

      const todaysAppointments = await Appointment.find({
        doctorId: { $in: filtered.map((d) => d._id) },
        appointmentDate: today,
        status: { $in: ACTIVE_SLOT_STATUSES },
      }).lean();

      const bookedByDoctor = new Map<string, Set<string>>();
      for (const appt of todaysAppointments) {
        const key = appt.doctorId.toString();
        if (!bookedByDoctor.has(key)) bookedByDoctor.set(key, new Set());
        bookedByDoctor.get(key)!.add(appt.startTime);
      }

      filtered = filtered.filter((doc) => {
        const sched = scheduleMap.get(doc._id.toString());
        if (!sched) return false;
        const possible = generateScheduleSlots(sched, today);
        const booked = bookedByDoctor.get(doc._id.toString()) || new Set();
        if (booked.size >= sched.dailyAppointmentLimit) return false;
        return possible.some((slot) => !booked.has(slot.startTime));
      });
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
    const total = filtered.length;
    const paginated = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    const specializations = await DoctorProfile.distinct('specialization', { isActive: true });

    res.status(200).json({
      success: true,
      data: {
        doctors: paginated.map((d) => {
          const user = d.userId as unknown as {
            _id: string;
            name: string;
            email: string;
            phone: string;
            profileImage?: string;
          };
          return {
            id: d._id.toString(),
            userId: user._id.toString(),
            name: user.name,
            email: user.email,
            phone: user.phone,
            profileImage: user.profileImage || '',
            specialization: d.specialization,
            qualification: d.qualification,
            experience: d.experience,
            consultationFee: d.consultationFee,
            description: d.description,
            clinicAddress: d.clinicAddress,
            availability: d.availability,
            isActive: d.isActive,
          };
        }),
        specializations,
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

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctor = await DoctorProfile.findById(req.params.id)
      .populate('userId', 'name email phone profileImage')
      .lean();

    if (!doctor || !doctor.isActive) {
      return next(new AppError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND'));
    }

    const schedule = await Schedule.findOne({ doctorId: doctor._id }).lean();
    const user = doctor.userId as unknown as {
      _id: string;
      name: string;
      email: string;
      phone: string;
      profileImage?: string;
    };

    res.status(200).json({
      success: true,
      data: {
        doctor: {
          id: doctor._id.toString(),
          userId: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone,
          profileImage: user.profileImage || '',
          specialization: doctor.specialization,
          qualification: doctor.qualification,
          experience: doctor.experience,
          consultationFee: doctor.consultationFee,
          description: doctor.description,
          clinicAddress: doctor.clinicAddress,
          availability: doctor.availability,
          isActive: doctor.isActive,
        },
        schedule: schedule
          ? {
              workingDays: schedule.workingDays,
              startTime: schedule.startTime,
              endTime: schedule.endTime,
              slotDuration: schedule.slotDuration,
              breakStart: schedule.breakStart,
              breakEnd: schedule.breakEnd,
              blockedDates: schedule.blockedDates,
              dailyAppointmentLimit: schedule.dailyAppointmentLimit,
            }
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/availability', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { date } = req.query as { date?: string };
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return next(new AppError(400, 'Valid date query parameter (YYYY-MM-DD) is required', 'INVALID_DATE'));
    }

    const doctor = await DoctorProfile.findById(req.params.id).lean();
    if (!doctor || !doctor.isActive) {
      return next(new AppError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND'));
    }

    if (isPastDate(date)) {
      res.status(200).json({
        success: true,
        data: {
          date,
          isAvailable: false,
          slots: [],
          reason: 'Cannot view or book slots for past dates',
        },
      });
      return;
    }

    const schedule = await Schedule.findOne({ doctorId: doctor._id }).lean();
    if (!schedule) {
      res.status(200).json({
        success: true,
        data: {
          date,
          isAvailable: false,
          slots: [],
          reason: 'Doctor schedule is not configured yet',
        },
      });
      return;
    }

    const allSlots = generateScheduleSlots(schedule, date);
    if (allSlots.length === 0) {
      res.status(200).json({
        success: true,
        data: {
          date,
          isAvailable: false,
          slots: [],
          reason: schedule.blockedDates.includes(date)
            ? 'Doctor is unavailable on this date'
            : 'No working hours on this day',
        },
      });
      return;
    }

    const bookedAppointments = await Appointment.find({
      doctorId: doctor._id,
      appointmentDate: date,
      status: { $in: ACTIVE_SLOT_STATUSES },
    })
      .select('startTime')
      .lean();

    if (bookedAppointments.length >= schedule.dailyAppointmentLimit) {
      res.status(200).json({
        success: true,
        data: {
          date,
          isAvailable: false,
          slots: [],
          reason: 'Daily appointment limit reached for this date',
        },
      });
      return;
    }

    const bookedSet = new Set(bookedAppointments.map((a) => a.startTime));
    const availableSlots = allSlots.filter((s) => !bookedSet.has(s.startTime));

    res.status(200).json({
      success: true,
      data: {
        date,
        isAvailable: availableSlots.length > 0,
        slots: availableSlots,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

