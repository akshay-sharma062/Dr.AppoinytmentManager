import { NextFunction, Request, Response } from 'express';
import { User, UserRole } from '../models/User.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js';
import { AppError } from '../utils/errors.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    profileImage?: string;
    doctorProfileId?: string;
  };
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      return next(new AppError(401, 'Invalid or expired authentication token', 'INVALID_TOKEN'));
    }

    const user = await User.findById(payload.userId).lean();
    if (!user) {
      return next(new AppError(401, 'User account no longer exists', 'UNAUTHORIZED'));
    }

    let doctorProfileId: string | undefined;
    if (user.role === 'DOCTOR') {
      const doctorProfile = await DoctorProfile.findOne({ userId: user._id }).select('_id').lean();
      doctorProfileId = doctorProfile?._id.toString();
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage,
      doctorProfileId,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(403, 'You do not have permission to access this resource', 'FORBIDDEN')
      );
    }
    next();
  };
}

