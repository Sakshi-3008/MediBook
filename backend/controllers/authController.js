import bcrypt from 'bcryptjs';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { runWithTransactionFallback } from '../utils/transaction.js';
import {
  createHttpError,
  validateEmail,
  validateName,
  validatePhone
} from '../utils/validation.js';

export function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    profileImage: user.profileImage || '',
    role: user.role,
    isActive: user.isActive
  };
}

export async function register(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawRole = body.role === undefined || body.role === '' ? 'patient' : body.role;

  if (rawRole === 'admin') {
    throw createHttpError(403, 'Admin accounts cannot be publicly registered');
  }
  if (!['patient', 'doctor'].includes(rawRole)) {
    throw createHttpError(400, 'Role must be patient or doctor');
  }

  const name = validateName(body.name);
  const email = validateEmail(body.email);
  const phone = validatePhone(body.phone, { required: true });

  const password = body.password;
  if (typeof password !== 'string' || password.length < 8 || password.length > 128 || !password.trim()) {
    throw createHttpError(400, 'Password must be at least 8 characters');
  }

  const confirmation = body.confirmPassword !== undefined ? body.confirmPassword : body.confirm;
  if (confirmation !== undefined && confirmation !== password) {
    throw createHttpError(400, 'Passwords do not match');
  }

  if (await User.exists({ email })) {
    throw createHttpError(409, 'An account with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  let createdUserId = null;

  const user = await runWithTransactionFallback(
    async (session) => {
      const options = session ? { session } : {};
      const [createdUser] = await User.create(
        [
          {
            name,
            email,
            password: hashedPassword,
            phone,
            role: rawRole
          }
        ],
        options
      );
      createdUserId = createdUser._id;

      if (rawRole === 'doctor') {
        await Doctor.create(
          [
            {
              userId: createdUser._id,
              approvalStatus: 'pending'
            }
          ],
          options
        );
      }

      return createdUser;
    },
    async () => {
      if (createdUserId) {
        await User.findByIdAndDelete(createdUserId);
      }
    }
  );

  res.status(201).json({
    token: generateToken(user),
    user: serializeUser(user)
  });
}

export async function login(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (typeof body.email !== 'string' || typeof body.password !== 'string' || !body.email.trim() || !body.password) {
    throw createHttpError(400, 'Enter your email and password');
  }

  const email = body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await bcrypt.compare(body.password, user.password))) {
    throw createHttpError(401, 'Email or password is incorrect');
  }
  if (!user.isActive) {
    throw createHttpError(403, 'Your account is inactive. Please contact an administrator.');
  }

  res.json({
    token: generateToken(user),
    user: serializeUser(user)
  });
}

export async function me(req, res) {
  res.json({ user: serializeUser(req.user) });
}

export async function updateProfile(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  if (body.name !== undefined) {
    req.user.name = validateName(body.name);
  }
  if (body.phone !== undefined) {
    req.user.phone = validatePhone(body.phone, { required: false });
  }
  if (body.email !== undefined) {
    const email = validateEmail(body.email);
    if (await User.exists({ _id: { $ne: req.user._id }, email })) {
      throw createHttpError(409, 'An account with this email already exists');
    }
    req.user.email = email;
  }

  await req.user.save();
  res.json({ user: serializeUser(req.user), message: 'Profile updated successfully' });
}

export async function uploadProfileImage(req, res) {
  if (!req.file) {
    throw createHttpError(400, 'Choose an image to upload');
  }

  const profileImage = `/uploads/${req.file.filename}`;
  req.user.profileImage = profileImage;
  await req.user.save();

  if (req.user.role === 'doctor') {
    await Doctor.findOneAndUpdate({ userId: req.user._id }, { profileImage });
  }

  res.json({ profileImage, user: serializeUser(req.user) });
}
