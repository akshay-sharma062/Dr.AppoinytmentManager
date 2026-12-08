import { User } from './models/User.js';
import { DoctorProfile } from './models/DoctorProfile.js';
import { Schedule } from './models/Schedule.js';
import { Appointment } from './models/Appointment.js';

function formatDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase(): Promise<{
  doctorEmail: string;
  doctorPassword: string;
  patientEmail: string;
  patientPassword: string;
}> {
  const doctorEmail = process.env.SEED_DOCTOR_EMAIL || 'doctor@medicare.demo';
  const doctorPassword = process.env.SEED_DOCTOR_PASSWORD || 'Doctor@1234';
  const patientEmail = process.env.SEED_PATIENT_EMAIL || 'patient@medicare.demo';
  const patientPassword = process.env.SEED_PATIENT_PASSWORD || 'Patient@1234';

  await Promise.all([
    Appointment.deleteMany({}),
    Schedule.deleteMany({}),
    DoctorProfile.deleteMany({}),
    User.deleteMany({}),
  ]);

  const docUsers = await User.create([
    {
      name: 'Dr. Ananya Sharma',
      email: doctorEmail,
      password: doctorPassword,
      phone: '+91 98765 43210',
      role: 'DOCTOR',
      profileImage: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Dr. Rohan Mehta',
      email: 'rohan.mehta@medicare.demo',
      password: doctorPassword,
      phone: '+91 98765 43211',
      role: 'DOCTOR',
      profileImage: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Dr. Priya Nair',
      email: 'priya.nair@medicare.demo',
      password: doctorPassword,
      phone: '+91 98765 43212',
      role: 'DOCTOR',
      profileImage: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80',
    },
  ]);

  const doctorProfiles = await DoctorProfile.create([
    {
      userId: docUsers[0]._id,
      specialization: 'Cardiology',
      qualification: 'MD, DM (Cardiology), FACC',
      experience: 14,
      consultationFee: 1200,
      description:
        'Senior Consultant Cardiologist specializing in preventive cardiology, echocardiography, and hypertension management with 14+ years of clinical excellence.',
      clinicAddress: 'HeartCare Wing, Suite 302, MediCare Plaza, Bengaluru',
      availability: 'Mon - Sat, 09:00 AM - 05:00 PM',
      isActive: true,
    },
    {
      userId: docUsers[1]._id,
      specialization: 'Dermatology',
      qualification: 'MBBS, MD (Dermatology)',
      experience: 9,
      consultationFee: 850,
      description:
        'Board-certified dermatologist focused on clinical dermatology, acne & scar treatment, eczema care, and minimally invasive aesthetic procedures.',
      clinicAddress: 'Skin & Wellness Center, Floor 2, MediCare Plaza, Bengaluru',
      availability: 'Mon - Sat, 10:00 AM - 06:00 PM',
      isActive: true,
    },
    {
      userId: docUsers[2]._id,
      specialization: 'Pediatrics',
      qualification: 'MBBS, MD (Pediatrics), Fellowship in Neonatology',
      experience: 11,
      consultationFee: 700,
      description:
        'Compassionate pediatrician dedicated to infant wellness, childhood immunizations, nutrition counseling, and acute pediatric care.',
      clinicAddress: 'Childrens Care Pavilion, Ground Floor, MediCare Plaza, Bengaluru',
      availability: 'Mon - Fri, 09:00 AM - 04:00 PM',
      isActive: true,
    },
  ]);

  await Schedule.create([
    {
      doctorId: doctorProfiles[0]._id,
      workingDays: [1, 2, 3, 4, 5, 6],
      startTime: '09:00',
      endTime: '17:00',
      slotDuration: 30,
      breakStart: '13:00',
      breakEnd: '14:00',
      blockedDates: [],
      dailyAppointmentLimit: 16,
    },
    {
      doctorId: doctorProfiles[1]._id,
      workingDays: [1, 2, 3, 4, 5, 6],
      startTime: '10:00',
      endTime: '18:00',
      slotDuration: 30,
      breakStart: '13:30',
      breakEnd: '14:30',
      blockedDates: [],
      dailyAppointmentLimit: 16,
    },
    {
      doctorId: doctorProfiles[2]._id,
      workingDays: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '16:00',
      slotDuration: 20,
      breakStart: '12:30',
      breakEnd: '13:30',
      blockedDates: [],
      dailyAppointmentLimit: 18,
    },
  ]);

  const patients = await User.create([
    {
      name: 'Aarav Patel',
      email: patientEmail,
      password: patientPassword,
      phone: '+91 99887 76655',
      role: 'PATIENT',
    },
    {
      name: 'Sneha Kulkarni',
      email: 'sneha.kulkarni@medicare.demo',
      password: patientPassword,
      phone: '+91 99887 76656',
      role: 'PATIENT',
    },
    {
      name: 'Vikram Desai',
      email: 'vikram.desai@medicare.demo',
      password: patientPassword,
      phone: '+91 99887 76657',
      role: 'PATIENT',
    },
  ]);

  await Appointment.create([
    {
      patientId: patients[0]._id,
      doctorId: doctorProfiles[0]._id,
      appointmentDate: formatDateOffset(2),
      startTime: '10:00',
      endTime: '10:30',
      reason: 'Annual cardiac checkup and ECG review',
      notes: 'Mild palpitations after exercise last week',
      status: 'CONFIRMED',
    },
    {
      patientId: patients[1]._id,
      doctorId: doctorProfiles[0]._id,
      appointmentDate: formatDateOffset(3),
      startTime: '11:00',
      endTime: '11:30',
      reason: 'Blood pressure follow-up consultation',
      notes: 'Bringing 2-week home BP log',
      status: 'PENDING',
    },
    {
      patientId: patients[2]._id,
      doctorId: doctorProfiles[0]._id,
      appointmentDate: formatDateOffset(-2),
      startTime: '09:30',
      endTime: '10:00',
      reason: 'Cholesterol screening and lifestyle plan',
      status: 'COMPLETED',
    },
    {
      patientId: patients[0]._id,
      doctorId: doctorProfiles[1]._id,
      appointmentDate: formatDateOffset(-5),
      startTime: '15:00',
      endTime: '15:30',
      reason: 'Seasonal skin allergy evaluation',
      status: 'COMPLETED',
    },
    {
      patientId: patients[1]._id,
      doctorId: doctorProfiles[2]._id,
      appointmentDate: formatDateOffset(4),
      startTime: '09:40',
      endTime: '10:00',
      reason: 'Pediatric vaccination schedule review',
      status: 'PENDING',
    },
  ]);

  return { doctorEmail, doctorPassword, patientEmail, patientPassword };
}

