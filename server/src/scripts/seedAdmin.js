import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

/**
 * Securely provisions an Admin (TPO) account using environment variables.
 * Never expose admin creation on public registration routes.
 */
async function seedAdmin() {
  const name = process.env.ADMIN_NAME || 'Placement Admin (TPO)';
  const email = (process.env.ADMIN_EMAIL || 'admin@campushire.edu')
    .trim()
    .toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    console.error(
      'ADMIN_PASSWORD env variable (min 8 chars) is required to seed an admin.'
    );
    process.exit(1);
  }

  await connectDB();

  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.role = 'admin';
    existing.passwordHash = passwordHash;
    existing.authProvider = 'local';
    existing.failedLoginAttempts = 0;
    existing.lockUntil = null;
    await existing.save();
    console.log(`Updated existing admin user: ${email}`);
  } else {
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      authProvider: 'local',
    });
    console.log(`Created admin user: ${email}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch(async (err) => {
  console.error('Failed to seed admin:', err);
  await mongoose.disconnect();
  process.exit(1);
});
