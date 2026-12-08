# MediCare — Doctor Appointment Management System

A production-quality, full-stack Doctor Appointment Management System with separate **Patient** and **Doctor/Admin** experiences, role-based access control, atomic slot reservation, dynamic schedule management, and real-time analytics.

## Tech Stack

- **Frontend (`/client`)**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Radix UI primitives, Lucide React, React Hook Form, Zod, Sonner, Recharts, Framer Motion
- **Backend (`/server`)**: Node.js, Express.js, TypeScript, MongoDB, Mongoose, JWT (`HttpOnly` + `SameSite` cookies), bcryptjs, Zod, Helmet, CORS, Express Rate Limit
- **Testing**: Vitest + Supertest + `mongodb-memory-server` (API & security tests), Playwright (E2E tests)

## Project Structure

```text
/doctor-appointment-system
├── client/                 # Next.js App Router frontend
│   ├── src/
│   │   ├── app/            # Landing, Auth, Patient (/dashboard/*) & Doctor (/doctor/*) routes
│   │   ├── components/     # Reusable UI primitives, BookingWizardModal, Shells
│   │   ├── context/        # AuthContext
│   │   ├── lib/            # API client & date/timezone utilities
│   │   └── types/          # Shared TypeScript interfaces
│   └── tests/e2e/          # Playwright end-to-end tests
├── server/                 # Express + Mongoose REST API
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── middleware/     # JWT auth, RBAC, Zod validation
│   │   ├── models/         # User, DoctorProfile, Schedule, Appointment
│   │   ├── routes/         # /auth, /doctors, /appointments, /doctor
│   │   ├── utils/          # Error handler, JWT/cookies, timezone slot generator
│   │   └── seed.ts         # Development seed script
│   └── tests/              # Vitest + Supertest security & API test suite
├── .env.example
├── package.json
└── README.md
```

## Setup & Installation

1. **Configure Environment Variables**:
   Copy values from `.env.example` into `server/.env` and `client/.env.local`.

2. **Install Dependencies**:
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

3. **Start MongoDB**:
   Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017/doctor_appointment_system` (or update `MONGODB_URI` in `server/.env`).

4. **Seed Demo Data**:
   ```bash
   npm run seed
   ```

5. **Run Development Servers**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:5000/api`

## Scripts

- `npm run dev` — Run both backend and frontend concurrently
- `npm run build` — Build server TypeScript and Next.js production bundle
- `npm run typecheck` — Run TypeScript typechecking across server and client
- `npm run lint` — Run ESLint across server and client
- `npm run test` — Run backend Vitest + Supertest security & API test suite
- `npm run test:e2e` — Run Playwright end-to-end tests
- `npm run seed` — Populate 3 sample doctors, schedules, patients, and appointments

## API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Public patient registration (hardcoded `PATIENT` role, rejects escalation)
- `POST /api/auth/login` — Login with HttpOnly cookie
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` — Current authenticated user
- `PUT /api/auth/profile` — Update own profile
- `POST /api/auth/forgot-password` — Request password reset token
- `POST /api/auth/reset-password` — Reset password using token

### Doctors (`/api/doctors`)
- `GET /api/doctors` — Search & filter active doctors
- `GET /api/doctors/:id` — Doctor profile & schedule summary
- `GET /api/doctors/:id/availability?date=YYYY-MM-DD` — Real-time available slots

### Patient Appointments (`/api/appointments`, `PATIENT` only)
- `POST /api/appointments` — Book appointment (atomic slot reservation)
- `GET /api/appointments/my` — Own appointments
- `GET /api/appointments/:id` — Single appointment (ownership verified)
- `PATCH /api/appointments/:id/cancel` — Cancel eligible appointment (releases slot)

### Doctor Portal (`/api/doctor`, `DOCTOR` only)
- `GET /api/doctor/analytics` — Real-time KPIs, weekly/monthly trends, status distribution
- `GET /api/doctor/appointments` — Assigned appointments with search, filter, sort, pagination
- `GET /api/doctor/appointments/:id` — Appointment detail (ownership verified)
- `PATCH /api/doctor/appointments/:id/status` — Confirm, Reject, Complete, or Cancel
- `GET /api/doctor/patients` — Patients with appointments assigned to this doctor
- `GET /api/doctor/schedule` & `PUT /api/doctor/schedule` — Manage working hours & blocked dates
- `GET /api/doctor/profile` & `PUT /api/doctor/profile` — Update doctor profile

## Deployment

- **Backend**: Deploy `/server` to Render, Railway, or Fly.io with `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` set. Run `npm run build && npm start`.
- **Frontend**: Deploy `/client` to Vercel with `NEXT_PUBLIC_API_URL` pointing to your backend `/api` URL.

