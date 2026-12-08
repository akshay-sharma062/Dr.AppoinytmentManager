import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { User } from '../models/User.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { authenticate, AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AUTH_COOKIE_NAME, getAuthCookieOptions, signAuthToken } from '../utils/jwt.js';
import { AppError } from '../utils/errors.js';
import { env } from '../config/env.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
});

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  portal: z.enum(['PATIENT', 'DOCTOR']).optional(),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  profileImage: z.string().trim().max(500).optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

router.post(
  '/register',
  (req: Request, _res: Response, next: NextFunction) => {
    // Explicitly reject any attempt to self-assign a non-PATIENT role
    if (req.body && typeof req.body === 'object' && 'role' in req.body && req.body.role !== 'PATIENT') {
      return next(
        new AppError(
          403,
          'Public registration is restricted to patient accounts only.',
          'ROLE_ESCALATION_DENIED'
        )
      );
    }
    next();
  },
  validateBody(registerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, password, phone } = req.body;

      const existing = await User.findOne({ email });
      if (existing) {
        return next(new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS'));
      }

      const user = await User.create({
        name,
        email,
        password,
        phone,
        role: 'PATIENT', // Hardcoded: public registration always creates PATIENT
      });

      const token = signAuthToken({ userId: user._id.toString(), role: user.role });
      res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

      res.status(201).json({
        success: true,
        data: {
          user: {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            profileImage: user.profileImage,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  validateBody(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, portal } = req.body;
      const user = await User.findOne({ email }).select('+password');

      if (!user) {
        return next(new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS'));
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return next(new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS'));
      }

      if (portal === 'DOCTOR' && user.role !== 'DOCTOR') {
        return next(
          new AppError(403, 'Access denied. Doctor credentials required.', 'FORBIDDEN')
        );
      }

      let doctorProfileId: string | undefined;
      if (user.role === 'DOCTOR') {
        const dp = await DoctorProfile.findOne({ userId: user._id }).select('_id').lean();
        doctorProfileId = dp?._id.toString();
      }

      const token = signAuthToken({ userId: user._id.toString(), role: user.role });
      res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            profileImage: user.profileImage,
            doctorProfileId,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    ...getAuthCookieOptions(),
    maxAge: undefined,
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

router.put(
  '/profile',
  authenticate,
  validateBody(updateProfileSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const updates: Record<string, string> = {};
      if (req.body.name !== undefined) updates.name = req.body.name;
      if (req.body.phone !== undefined) updates.phone = req.body.phone;
      if (req.body.profileImage !== undefined) updates.profileImage = req.body.profileImage;

      const updated = await User.findByIdAndUpdate(
        req.user!.id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();

      if (!updated) {
        return next(new AppError(404, 'User not found', 'NOT_FOUND'));
      }

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: updated._id.toString(),
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            role: updated.role,
            profileImage: updated.profileImage,
            doctorProfileId: req.user!.doctorProfileId,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/forgot-password',
  validateBody(forgotPasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email });

      let devResetToken: string | undefined;
      if (user) {
        const rawToken = crypto.randomBytes(24).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.resetPasswordTokenHash = tokenHash;
        user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        if (env.NODE_ENV !== 'production') {
          devResetToken = rawToken;
        }
      }

      res.status(200).json({
        success: true,
        message: 'If an account with that email exists, a password reset link has been generated.',
        ...(devResetToken ? { devResetToken } : {}),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/reset-password',
  validateBody(resetPasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, newPassword } = req.body;
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

      const user = await User.findOne({
        resetPasswordTokenHash: tokenHash,
        resetPasswordExpiresAt: { $gt: new Date() },
      }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

      if (!user) {
        return next(new AppError(400, 'Invalid or expired reset token', 'INVALID_RESET_TOKEN'));
      }

      user.password = newPassword;
      user.resetPasswordTokenHash = undefined;
      user.resetPasswordExpiresAt = undefined;
      await user.save();

      res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. You can now log in.',
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

