import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { DoctorProfile } from '../src/models/DoctorProfile.js';
import { Schedule } from '../src/models/Schedule.js';
import { Appointment } from '../src/models/Appointment.js';

const app = createApp();

function getFutureWorkingDate(daysAhead = 7): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  // Ensure it's a weekday (Mon-Fri)
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

async function createDoctorFixture(email: string, name: string) {
  const user = await User.create({
    name,
    email,
    password: 'Doctor@1234',
    phone: '+91 9876500001',
    role: 'DOCTOR',
  });
  const profile = await DoctorProfile.create({
    userId: user._id,
    specialization: 'Cardiology',
    qualification: 'MD, DM',
    experience: 10,
    consultationFee: 1000,
    clinicAddress: '100 Health Ave',
    availability: 'Mon - Fri, 09:00 AM - 05:00 PM',
    isActive: true,
  });
  await Schedule.create({
    doctorId: profile._id,
    workingDays: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '17:00',
    slotDuration: 30,
    breakStart: '13:00',
    breakEnd: '14:00',
    blockedDates: [],
    dailyAppointmentLimit: 20,
  });
  return { user, profile };
}

describe('Doctor Appointment Management System - Security & API Tests', () => {
  it('TEST 1: Register a new patient and verify that their role is PATIENT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Patient',
      email: 'alice@example.com',
      password: 'Password@123',
      phone: '+91 9000011111',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('PATIENT');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('TEST 2: Attempt to register with role DOCTOR and verify privilege escalation is rejected', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Mallory Escalate',
      email: 'mallory@example.com',
      password: 'Password@123',
      phone: '+91 9000022222',
      role: 'DOCTOR',
    });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROLE_ESCALATION_DENIED');

    const userInDb = await User.findOne({ email: 'mallory@example.com' });
    expect(userInDb).toBeNull();
  });

  it('TEST 4: Login as a patient and call /api/doctor/appointments -> HTTP 403', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Bob Patient',
      email: 'bob@example.com',
      password: 'Password@123',
      phone: '+91 9000033333',
    });

    const docRes = await agent.get('/api/doctor/appointments');
    expect(docRes.status).toBe(403);
    expect(docRes.body.error.code).toBe('FORBIDDEN');

    const schedRes = await agent.put('/api/doctor/schedule').send({
      workingDays: [1, 2, 3],
      startTime: '09:00',
      endTime: '17:00',
      slotDuration: 30,
      dailyAppointmentLimit: 10,
    });
    expect(schedRes.status).toBe(403);
  });

  it('TEST 5: Patient A attempts to view Patient B appointment -> HTTP 403', async () => {
    const { profile: doctor } = await createDoctorFixture('doc1@clinic.com', 'Dr. One');
    const futureDate = getFutureWorkingDate(5);

    const patientA = request.agent(app);
    await patientA.post('/api/auth/register').send({
      name: 'Patient A',
      email: 'patienta@example.com',
      password: 'Password@123',
      phone: '+91 9000044441',
    });

    const patientB = request.agent(app);
    await patientB.post('/api/auth/register').send({
      name: 'Patient B',
      email: 'patientb@example.com',
      password: 'Password@123',
      phone: '+91 9000044442',
    });

    const bookRes = await patientB.post('/api/appointments').send({
      doctorId: doctor._id.toString(),
      appointmentDate: futureDate,
      startTime: '10:00',
      reason: 'Routine checkup',
    });
    expect(bookRes.status).toBe(201);
    const apptId = bookRes.body.data.appointment._id;

    // Patient A tries to view Patient B's appointment
    const viewRes = await patientA.get(`/api/appointments/${apptId}`);
    expect(viewRes.status).toBe(403);

    // Patient A tries to cancel Patient B's appointment
    const cancelRes = await patientA.patch(`/api/appointments/${apptId}/cancel`).send({});
    expect(cancelRes.status).toBe(403);
  });

  it('TEST 6: Doctor A attempts to view or modify Doctor B appointment -> HTTP 403', async () => {
    const { profile: docA } = await createDoctorFixture('doca@clinic.com', 'Dr. A');
    const { profile: docB } = await createDoctorFixture('docb@clinic.com', 'Dr. B');
    const futureDate = getFutureWorkingDate(6);

    const patient = request.agent(app);
    await patient.post('/api/auth/register').send({
      name: 'Patient One',
      email: 'p1@example.com',
      password: 'Password@123',
      phone: '+91 9000055551',
    });

    const bookRes = await patient.post('/api/appointments').send({
      doctorId: docB._id.toString(),
      appointmentDate: futureDate,
      startTime: '11:00',
      reason: 'Follow-up visit',
    });
    expect(bookRes.status).toBe(201);
    const apptId = bookRes.body.data.appointment._id;

    const docAAgent = request.agent(app);
    const loginRes = await docAAgent.post('/api/auth/login').send({
      email: 'doca@clinic.com',
      password: 'Doctor@1234',
      portal: 'DOCTOR',
    });
    expect(loginRes.status).toBe(200);
    expect(docA).toBeDefined();

    const viewRes = await docAAgent.get(`/api/doctor/appointments/${apptId}`);
    expect(viewRes.status).toBe(403);

    const patchRes = await docAAgent
      .patch(`/api/doctor/appointments/${apptId}/status`)
      .send({ status: 'CONFIRMED' });
    expect(patchRes.status).toBe(403);
  });

  it('TEST 7: Book the same doctor/time slot twice -> second booking rejected (409)', async () => {
    const { profile: doctor } = await createDoctorFixture('doc2@clinic.com', 'Dr. Two');
    const futureDate = getFutureWorkingDate(7);

    const patient1 = request.agent(app);
    await patient1.post('/api/auth/register').send({
      name: 'P1',
      email: 'p1dup@example.com',
      password: 'Password@123',
      phone: '+91 9000066661',
    });

    const patient2 = request.agent(app);
    await patient2.post('/api/auth/register').send({
      name: 'P2',
      email: 'p2dup@example.com',
      password: 'Password@123',
      phone: '+91 9000066662',
    });

    const res1 = await patient1.post('/api/appointments').send({
      doctorId: doctor._id.toString(),
      appointmentDate: futureDate,
      startTime: '09:30',
      reason: 'Consultation',
    });
    expect(res1.status).toBe(201);

    const res2 = await patient2.post('/api/appointments').send({
      doctorId: doctor._id.toString(),
      appointmentDate: futureDate,
      startTime: '09:30',
      reason: 'Consultation',
    });
    expect(res2.status).toBe(409);
    expect(res2.body.error.code).toBe('SLOT_ALREADY_BOOKED');
  });

  it('TEST 8: Attempt to book an appointment in the past -> HTTP 400', async () => {
    const { profile: doctor } = await createDoctorFixture('doc3@clinic.com', 'Dr. Three');
    const patient = request.agent(app);
    await patient.post('/api/auth/register').send({
      name: 'Past Patient',
      email: 'past@example.com',
      password: 'Password@123',
      phone: '+91 9000077771',
    });

    const res = await patient.post('/api/appointments').send({
      doctorId: doctor._id.toString(),
      appointmentDate: '2020-01-15',
      startTime: '10:00',
      reason: 'Past booking attempt',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PAST_APPOINTMENT');
  });

  it('TEST 9, 10, 11, 12: Doctor confirm/complete, patient blocked from completing, completed cannot be cancelled, cancelled releases slot', async () => {
    const { profile: doctor } = await createDoctorFixture('doc4@clinic.com', 'Dr. Four');
    const futureDate = getFutureWorkingDate(8);

    const patient = request.agent(app);
    await patient.post('/api/auth/register').send({
      name: 'Lifecycle Patient',
      email: 'life@example.com',
      password: 'Password@123',
      phone: '+91 9000088881',
    });

    const docAgent = request.agent(app);
    await docAgent.post('/api/auth/login').send({
      email: 'doc4@clinic.com',
      password: 'Doctor@1234',
      portal: 'DOCTOR',
    });

    // Book slot 10:00
    const book1 = await patient.post('/api/appointments').send({
      doctorId: doctor._id.toString(),
      appointmentDate: futureDate,
      startTime: '10:00',
      reason: 'Heart check',
    });
    expect(book1.status).toBe(201);
    const appt1Id = book1.body.data.appointment._id;

    // TEST 10: Patient attempts to mark an appointment as COMPLETED -> 403
    const patientComplete = await patient
      .patch(`/api/doctor/appointments/${appt1Id}/status`)
      .send({ status: 'COMPLETED' });
    expect(patientComplete.status).toBe(403);

    // TEST 9: Doctor confirms appointment
    const confirmRes = await docAgent
      .patch(`/api/doctor/appointments/${appt1Id}/status`)
      .send({ status: 'CONFIRMED' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.appointment.status).toBe('CONFIRMED');

    // Doctor marks as COMPLETED
    const completeRes = await docAgent
      .patch(`/api/doctor/appointments/${appt1Id}/status`)
      .send({ status: 'COMPLETED' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.appointment.status).toBe('COMPLETED');

    // TEST 11: Attempt to cancel a completed appointment -> 400
    const cancelCompleted = await patient
      .patch(`/api/appointments/${appt1Id}/cancel`)
      .send({ cancellationReason: 'Changed mind' });
    expect(cancelCompleted.status).toBe(400);
    expect(cancelCompleted.body.error.code).toBe('CANNOT_CANCEL_COMPLETED');

    // TEST 12: Book 11:00, cancel it, verify slot 11:00 is released and bookable again
    const book2 = await patient.post('/api/appointments').send({
      doctorId: doctor._id.toString(),
      appointmentDate: futureDate,
      startTime: '11:00',
      reason: 'Second visit',
    });
    expect(book2.status).toBe(201);
    const appt2Id = book2.body.data.appointment._id;

    const cancel2 = await patient.patch(`/api/appointments/${appt2Id}/cancel`).send({});
    expect(cancel2.status).toBe(200);
    expect(cancel2.body.data.appointment.status).toBe('CANCELLED');

    // Check availability includes 11:00 again
    const availRes = await request(app).get(
      `/api/doctors/${doctor._id.toString()}/availability?date=${futureDate}`
    );
    expect(availRes.status).toBe(200);
    const slotTimes = availRes.body.data.slots.map((s: { startTime: string }) => s.startTime);
    expect(slotTimes).toContain('11:00');
    expect(slotTimes).not.toContain('10:00');

    // Re-booking 11:00 succeeds
    const rebook2 = await patient.post('/api/appointments').send({
      doctorId: doctor._id.toString(),
      appointmentDate: futureDate,
      startTime: '11:00',
      reason: 'Rebooked slot',
    });
    expect(rebook2.status).toBe(201);
  });

  it('Edge cases: invalid email, wrong password, unauthenticated access, invalid date, schedule update', async () => {
    const badEmail = await request(app).post('/api/auth/register').send({
      name: 'Bad Email',
      email: 'not-an-email',
      password: 'Password@123',
      phone: '1234567890',
    });
    expect(badEmail.status).toBe(400);

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'nonexistent@example.com',
      password: 'WrongPassword',
    });
    expect(wrongPass.status).toBe(401);

    const unauth = await request(app).get('/api/appointments/my');
    expect(unauth.status).toBe(401);

    const { profile: doctor } = await createDoctorFixture('doc5@clinic.com', 'Dr. Five');
    const badDate = await request(app).get(`/api/doctors/${doctor._id}/availability?date=bad-date`);
    expect(badDate.status).toBe(400);

    // Doctor schedule update & blocked date
    const docAgent = request.agent(app);
    await docAgent.post('/api/auth/login').send({
      email: 'doc5@clinic.com',
      password: 'Doctor@1234',
      portal: 'DOCTOR',
    });
    const futureDate = getFutureWorkingDate(9);
    const schedUpdate = await docAgent.put('/api/doctor/schedule').send({
      workingDays: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '17:00',
      slotDuration: 30,
      breakStart: '13:00',
      breakEnd: '14:00',
      blockedDates: [futureDate],
      dailyAppointmentLimit: 10,
    });
    expect(schedUpdate.status).toBe(200);

    const blockedAvail = await request(app).get(
      `/api/doctors/${doctor._id}/availability?date=${futureDate}`
    );
    expect(blockedAvail.status).toBe(200);
    expect(blockedAvail.body.data.isAvailable).toBe(false);
    expect(blockedAvail.body.data.slots).toHaveLength(0);

    // Verify Appointment model count
    const count = await Appointment.countDocuments({});
    expect(count).toBe(0);
  });
});

