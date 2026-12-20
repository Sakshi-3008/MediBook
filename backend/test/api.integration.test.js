import 'dotenv/config';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import app, { syncDatabaseIndexes } from '../server.js';

const TEST_DB_NAME = 'medibook_automated_test';

let server = null;
let baseUrl = '';
let dbAvailable = false;
let skipReason = '';

const createdUploadFiles = [];

function futureDate(daysAhead = 5) {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

async function apiRequest(endpoint, { method = 'GET', token, body, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: payload
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-medibook';

  if (!process.env.MONGO_URI) {
    skipReason = 'MONGO_URI is not configured';
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: TEST_DB_NAME,
      serverSelectionTimeoutMS: 5000
    });
    await mongoose.connection.dropDatabase();
    await syncDatabaseIndexes();
    server = await new Promise((resolve) => {
      const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}/api`;
    dbAvailable = true;
  } catch (error) {
    skipReason = `Test database unavailable: ${error.message}`;
  }
});

test.after(async () => {
  for (const filename of createdUploadFiles) {
    const filePath = fileURLToPath(new URL(`../uploads/${filename}`, import.meta.url));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

test('full end-to-end MediBook API workflow across registration, auth, profiles, availability, booking, cancellation, and admin', async (t) => {
  if (!dbAvailable) {
    t.skip(skipReason);
    return;
  }

  const adminEmail = 'admin-test@medibook.local';
  const adminPassword = 'AdminPassword123!';
  await User.create({
    name: 'Test Admin',
    email: adminEmail,
    password: await bcrypt.hash(adminPassword, 10),
    phone: '+91 9000000000',
    role: 'admin'
  });

  // 1. REGISTRATION VALIDATIONS
  await t.test('rejects invalid email, short password, missing fields, mismatched passwords, and admin role', async () => {
    const missing = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name: 'Aanya', email: 'aanya@test.com', password: 'Password123' }
    });
    assert.equal(missing.status, 400);

    const invalidEmail = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Aanya',
        email: 'invalid-email',
        phone: '+91 9876543210',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'patient'
      }
    });
    assert.equal(invalidEmail.status, 400);

    const shortPw = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Aanya',
        email: 'aanya@test.com',
        phone: '+91 9876543210',
        password: 'short',
        confirmPassword: 'short',
        role: 'patient'
      }
    });
    assert.equal(shortPw.status, 400);

    const mismatch = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Aanya',
        email: 'aanya@test.com',
        phone: '+91 9876543210',
        password: 'Password123',
        confirmPassword: 'DifferentPassword123',
        role: 'patient'
      }
    });
    assert.equal(mismatch.status, 400);

    const adminAttempt = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Hacker',
        email: 'hacker@test.com',
        phone: '+91 9876543210',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'admin'
      }
    });
    assert.equal(adminAttempt.status, 403);
  });

  // 2. PATIENT & DOCTOR REGISTRATION + ROLLBACK SAFETY
  let patientToken = '';
  let patient2Token = '';
  let doctorToken = '';
  let doctorId = '';

  await t.test('registers patient and doctor, enforces 409 on duplicate email, and preserves Doctor.userId', async () => {
    const p1 = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Riya Sharma',
        email: '  Riya@Test.com ',
        phone: '+91 98765 11111',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'patient'
      }
    });
    assert.equal(p1.status, 201);
    assert.equal(p1.data.user.email, 'riya@test.com');
    assert.equal(p1.data.user.role, 'patient');
    assert.ok(p1.data.token);
    assert.equal(p1.data.user.password, undefined);
    patientToken = p1.data.token;

    const dup = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Riya Clone',
        email: 'riya@test.com',
        phone: '+91 98765 22222',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'patient'
      }
    });
    assert.equal(dup.status, 409);

    const p2 = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Karan Mehta',
        email: 'karan@test.com',
        phone: '+91 98765 33333',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'patient'
      }
    });
    assert.equal(p2.status, 201);
    patient2Token = p2.data.token;

    const d1 = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Dr. Arjun Verma',
        email: 'arjun@clinic.com',
        phone: '+91 98111 44444',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'doctor'
      }
    });
    assert.equal(d1.status, 201);
    assert.equal(d1.data.user.role, 'doctor');
    doctorToken = d1.data.token;

    const docRecord = await Doctor.findOne({ userId: d1.data.user.id });
    assert.ok(docRecord);
    assert.equal(docRecord.approvalStatus, 'pending');
    doctorId = String(docRecord._id);

    // Simulate Doctor profile failure during registration to verify transaction rolls back User
    const origDoctorCreate = Doctor.create.bind(Doctor);
    Doctor.create = async () => {
      throw new Error('Simulated doctor profile write failure');
    };
    try {
      const failedDocReg = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          name: 'Dr. Rollback Test',
          email: 'rollback-doc@clinic.com',
          phone: '+91 98111 55555',
          password: 'Password123',
          confirmPassword: 'Password123',
          role: 'doctor'
        }
      });
      assert.equal(failedDocReg.status, 500);
      assert.equal(await User.exists({ email: 'rollback-doc@clinic.com' }), null);
    } finally {
      Doctor.create = origDoctorCreate;
    }
  });

  // 3. AUTHENTICATION & ROLE AUTHORIZATION
  let adminToken = '';
  await t.test('enforces login credentials, JWT validation, and role-based route protection', async () => {
    const badLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'riya@test.com', password: 'WrongPassword' }
    });
    assert.equal(badLogin.status, 401);

    const unauth = await apiRequest('/auth/me');
    assert.equal(unauth.status, 401);

    const badJwt = await apiRequest('/auth/me', { token: 'invalid.jwt.token' });
    assert.equal(badJwt.status, 401);

    const patientTriesDoctor = await apiRequest('/doctors/dashboard', { token: patientToken });
    assert.equal(patientTriesDoctor.status, 403);

    const doctorTriesAdmin = await apiRequest('/admin/dashboard', { token: doctorToken });
    assert.equal(doctorTriesAdmin.status, 403);

    const adminLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: adminPassword }
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.token;
  });

  // 4. PATIENT & DOCTOR PROFILES + PERSISTENCE + UNAUTHORIZED CHECK
  await t.test('updates patient and doctor profiles and persists changes', async () => {
    const patUpdate = await apiRequest('/auth/profile', {
      method: 'PUT',
      token: patientToken,
      body: { name: 'Riya Sharma Updated', phone: '+91 99999 00001' }
    });
    assert.equal(patUpdate.status, 200);
    assert.equal(patUpdate.data.user.name, 'Riya Sharma Updated');

    const patMe = await apiRequest('/auth/me', { token: patientToken });
    assert.equal(patMe.data.user.name, 'Riya Sharma Updated');
    assert.equal(patMe.data.user.phone, '+91 99999 00001');

    const patientTriesDoctorProfile = await apiRequest('/doctors/profile', {
      method: 'PUT',
      token: patientToken,
      body: { specialization: 'Cardiology' }
    });
    assert.equal(patientTriesDoctorProfile.status, 403);

    const docUpdate = await apiRequest('/doctors/profile', {
      method: 'PUT',
      token: doctorToken,
      body: {
        name: 'Arjun Verma',
        email: 'arjun@clinic.com',
        phone: '+91 98111 44445',
        specialization: 'Cardiology',
        qualification: 'MBBS, MD, DM (Cardiology)',
        experience: 11,
        consultationFee: 900,
        clinicAddress: '101 Heart Care Plaza, Pune',
        bio: 'Senior cardiologist focused on preventive cardiac care.'
      }
    });
    assert.equal(docUpdate.status, 200);
    assert.equal(docUpdate.data.doctor.specialization, 'Cardiology');
    assert.equal(docUpdate.data.doctor.clinicAddress, '101 Heart Care Plaza, Pune');
    assert.equal(docUpdate.data.doctor.experience, 11);
    assert.equal(docUpdate.data.doctor.consultationFee, 900);

    // Ensure no duplicate Doctor document was created
    assert.equal(await Doctor.countDocuments({ userId: docUpdate.data.user.id }), 1);

    // Test doctor profile image upload with valid tiny PNG
    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const formData = new FormData();
    formData.append('image', new Blob([pngBytes], { type: 'image/png' }), 'avatar.png');
    const photoRes = await apiRequest('/doctors/profile-image', {
      method: 'POST',
      token: doctorToken,
      formData
    });
    assert.equal(photoRes.status, 200);
    assert.ok(photoRes.data.profileImage.startsWith('/uploads/'));
    createdUploadFiles.push(path.basename(photoRes.data.profileImage));
  });

  // 5. AVAILABILITY MANAGEMENT (PENDING DOCTOR CAN ADD SLOTS; HIDDEN UNTIL APPROVED)
  const slotDate = futureDate(7);
  let slot1Id = '';
  let slot2Id = '';
  let slot3Id = '';

  await t.test('creates availability slots, prevents past/overlap/duplicate slots, and allows removing/re-adding unused slots', async () => {
    const pastSlot = await apiRequest('/availability', {
      method: 'POST',
      token: doctorToken,
      body: { date: '2020-01-01', startTime: '09:00', endTime: '10:00', slotDuration: 30 }
    });
    assert.equal(pastSlot.status, 400);

    const added = await apiRequest('/availability', {
      method: 'POST',
      token: doctorToken,
      body: { date: slotDate, startTime: '09:00', endTime: '10:30', slotDuration: 30 }
    });
    assert.equal(added.status, 201);
    assert.equal(added.data.added, 3);
    [slot1Id, slot2Id, slot3Id] = added.data.slots.map((s) => s._id);

    const overlap = await apiRequest('/availability', {
      method: 'POST',
      token: doctorToken,
      body: { date: slotDate, startTime: '09:15', endTime: '10:00', slotDuration: 30 }
    });
    assert.equal(overlap.status, 409);

    // Remove slot 3 and re-add it to verify partial unique index works!
    const removed = await apiRequest(`/availability/${slot3Id}`, {
      method: 'DELETE',
      token: doctorToken
    });
    assert.equal(removed.status, 200);

    const reAdded = await apiRequest('/availability', {
      method: 'POST',
      token: doctorToken,
      body: { date: slotDate, startTime: '10:00', endTime: '10:30', slotDuration: 30 }
    });
    assert.equal(reAdded.status, 201);
    slot3Id = reAdded.data.slots[0]._id;

    // Pending doctor must NOT appear in patient discovery or public availability
    const listPending = await apiRequest('/doctors');
    assert.equal(listPending.data.doctors.length, 0);

    const availPending = await apiRequest(`/availability/${doctorId}`);
    assert.equal(availPending.status, 404);
  });

  // 6. ADMIN APPROVAL WORKFLOW + DISCOVERY VISIBILITY
  await t.test('lists pending doctors in admin, handles rejection/approval, and makes approved doctor visible', async () => {
    const pendingList = await apiRequest('/admin/doctors?status=pending', { token: adminToken });
    assert.equal(pendingList.status, 200);
    assert.equal(pendingList.data.doctors.length, 1);

    // Reject then approve to verify both transitions
    const rejectDoc = await apiRequest(`/admin/doctors/${doctorId}/status`, {
      method: 'PUT',
      token: adminToken,
      body: { approvalStatus: 'rejected' }
    });
    assert.equal(rejectDoc.status, 200);
    assert.equal((await apiRequest('/doctors')).data.doctors.length, 0);

    const approveDoc = await apiRequest(`/admin/doctors/${doctorId}/status`, {
      method: 'PUT',
      token: adminToken,
      body: { approvalStatus: 'approved' }
    });
    assert.equal(approveDoc.status, 200);

    const discover = await apiRequest('/doctors?search=Arjun&specialization=Cardiology');
    assert.equal(discover.status, 200);
    assert.equal(discover.data.doctors.length, 1);
    assert.equal(discover.data.doctors[0].availableSlotsCount, 3);

    const availPublic = await apiRequest(`/availability/${doctorId}`);
    assert.equal(availPublic.status, 200);
    assert.equal(availPublic.data.availability.length, 3);
  });

  // 7. APPOINTMENT BOOKING, DOUBLE BOOKING PREVENTION, CONFIRM/COMPLETE, REJECT, CANCEL & SLOT RELEASE
  await t.test('handles atomic booking, prevents double booking, supports confirm/complete and reject/cancel slot release', async () => {
    // Concurrent double booking attempt on slot1Id
    const [b1, b2] = await Promise.all([
      apiRequest('/appointments', {
        method: 'POST',
        token: patientToken,
        body: { availabilityId: slot1Id, reason: 'Chest tightness checkup' }
      }),
      apiRequest('/appointments', {
        method: 'POST',
        token: patient2Token,
        body: { availabilityId: slot1Id, reason: 'Second patient trying same slot' }
      })
    ]);

    const statuses = [b1.status, b2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);

    const wonBooking = b1.status === 201 ? b1.data.appointment : b2.data.appointment;
    const winnerToken = b1.status === 201 ? patientToken : patient2Token;
    const loserToken = b1.status === 201 ? patient2Token : patientToken;

    // Booked slot cannot be deleted by doctor
    const deleteBooked = await apiRequest(`/availability/${slot1Id}`, {
      method: 'DELETE',
      token: doctorToken
    });
    assert.equal(deleteBooked.status, 409);

    // Other patient cannot cancel someone else's appointment
    const illegalCancel = await apiRequest(`/appointments/${wonBooking._id}/cancel`, {
      method: 'PUT',
      token: loserToken
    });
    assert.equal(illegalCancel.status, 403);

    // Both dashboards show the appointment with consistent details
    const patDash = await apiRequest('/appointments/my', { token: winnerToken });
    const docDash = await apiRequest('/doctors/dashboard', { token: doctorToken });
    assert.equal(patDash.data.appointments.length, 1);
    assert.equal(docDash.data.appointments.length, 1);
    assert.equal(docDash.data.appointments[0].patientId.phone.length > 0, true);

    // Doctor confirms then completes appointment 1
    const confirmed = await apiRequest(`/appointments/${wonBooking._id}/status`, {
      method: 'PUT',
      token: doctorToken,
      body: { status: 'confirmed' }
    });
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.data.appointment.status, 'confirmed');

    // Completed cannot be cancelled; invalid confirmed->rejected blocked
    const invalidReject = await apiRequest(`/appointments/${wonBooking._id}/status`, {
      method: 'PUT',
      token: doctorToken,
      body: { status: 'rejected' }
    });
    assert.equal(invalidReject.status, 400);

    const completed = await apiRequest(`/appointments/${wonBooking._id}/status`, {
      method: 'PUT',
      token: doctorToken,
      body: { status: 'completed' }
    });
    assert.equal(completed.status, 200);

    const cancelCompleted = await apiRequest(`/appointments/${wonBooking._id}/cancel`, {
      method: 'PUT',
      token: winnerToken
    });
    assert.equal(cancelCompleted.status, 400);

    // Patient books slot 2 -> Doctor rejects -> Slot 2 becomes available again!
    const book2 = await apiRequest('/appointments', {
      method: 'POST',
      token: patientToken,
      body: { availabilityId: slot2Id, reason: 'Follow up' }
    });
    assert.equal(book2.status, 201);

    const rejected = await apiRequest(`/appointments/${book2.data.appointment._id}/status`, {
      method: 'PUT',
      token: doctorToken,
      body: { status: 'rejected' }
    });
    assert.equal(rejected.status, 200);

    const availAfterReject = await apiRequest(`/availability/${doctorId}`);
    assert.equal(
      availAfterReject.data.availability.some((s) => s._id === slot2Id),
      true
    );

    // Patient re-books released slot 2 -> Patient cancels -> Slot 2 becomes available again & remains in history!
    const rebook2 = await apiRequest('/appointments', {
      method: 'POST',
      token: patientToken,
      body: { availabilityId: slot2Id, reason: 'Rebooked slot' }
    });
    assert.equal(rebook2.status, 201);

    const cancelled = await apiRequest(`/appointments/${rebook2.data.appointment._id}/cancel`, {
      method: 'PUT',
      token: patientToken
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.appointment.status, 'cancelled');

    const availAfterCancel = await apiRequest(`/availability/${doctorId}`);
    assert.equal(
      availAfterCancel.data.availability.some((s) => s._id === slot2Id),
      true
    );

    // Admin dashboard, users, doctors, appointments verify full counts and history retention
    const adminDash = await apiRequest('/admin/dashboard', { token: adminToken });
    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.data.users, 4);
    assert.equal(adminDash.data.patients, 2);
    assert.equal(adminDash.data.doctors, 1);
    assert.equal(adminDash.data.pendingDoctors, 0);
    assert.equal(adminDash.data.appointments, 3);
    assert.equal(adminDash.data.appointmentStatuses.completed, 1);
    assert.equal(adminDash.data.appointmentStatuses.rejected, 1);
    assert.equal(adminDash.data.appointmentStatuses.cancelled, 1);

    const adminUsers = await apiRequest('/admin/users', { token: adminToken });
    assert.equal(adminUsers.status, 200);
    assert.equal(adminUsers.data.users.length, 4);

    const adminAppts = await apiRequest('/admin/appointments', { token: adminToken });
    assert.equal(adminAppts.status, 200);
    assert.equal(adminAppts.data.appointments.length, 3);
  });
});
