import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import connectDB from './config/db.js';
import { errors, notFound } from './middleware/errorMiddleware.js';
import Appointment from './models/Appointment.js';
import Availability from './models/Availability.js';
import Doctor from './models/Doctor.js';
import User from './models/User.js';
import adminRoutes from './routes/adminRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import authRoutes from './routes/authRoutes.js';
import availabilityRoutes from './routes/availabilityRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';

const app = express();

const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (configuredOrigins.includes(origin)) return callback(null, true);
      if (
        process.env.NODE_ENV !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(Object.assign(new Error('Origin not allowed by CORS'), { status: 403 }));
    }
  })
);

app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use('/uploads', express.static(fileURLToPath(new URL('./uploads/', import.meta.url))));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'MediBook API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errors);

export async function ensureAdmin() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return;
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  if (!email) return;
  if (!(await User.exists({ email }))) {
    await User.create({
      name: 'MediBook Admin',
      email,
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
      role: 'admin'
    });
  }
}

export async function syncDatabaseIndexes() {
  await Promise.all([
    User.syncIndexes(),
    Doctor.syncIndexes(),
    Availability.syncIndexes(),
    Appointment.syncIndexes()
  ]);
}

export async function start() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is required');
    }
    await connectDB();
    await syncDatabaseIndexes();
    await ensureAdmin();
    const port = process.env.PORT || 5000;
    return app.listen(port, () => console.log(`MediBook API listening on ${port}`));
  } catch (error) {
    console.error('Startup failed:', error.message);
    process.exit(1);
  }
}

const isEntrypoint =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isEntrypoint && process.env.NODE_ENV !== 'test') {
  start();
}

export default app;
