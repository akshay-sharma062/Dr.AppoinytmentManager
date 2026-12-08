import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './utils/errors.js';
import authRoutes from './routes/auth.js';
import doctorsRoutes from './routes/doctors.js';
import appointmentsRoutes from './routes/appointments.js';
import doctorRoutes from './routes/doctor.js';

export function createApp() {
  const app = express();
  const helmetMiddleware =
    (helmet as unknown as { default?: () => express.RequestHandler }).default ??
    (helmet as unknown as () => express.RequestHandler);

  app.use(helmetMiddleware());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Rate limiting for auth & API endpoints (relaxed in test environment)
  if (env.NODE_ENV !== 'test') {
    const apiLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    });
    app.use('/api', apiLimiter);
  }

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/doctors', doctorsRoutes);
  app.use('/api/appointments', appointmentsRoutes);
  app.use('/api/doctor', doctorRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

