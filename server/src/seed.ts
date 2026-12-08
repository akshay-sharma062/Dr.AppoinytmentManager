import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { seedDatabase } from './seedData.js';

dotenv.config();

async function seed() {
  await connectDatabase();
  console.log('Connected to MongoDB for seeding...');
  const creds = await seedDatabase();
  console.log('Seed completed successfully.');
  console.log(`Demo Doctor:  ${creds.doctorEmail} / ${creds.doctorPassword}`);
  console.log(`Demo Patient: ${creds.patientEmail} / ${creds.patientPassword}`);
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
