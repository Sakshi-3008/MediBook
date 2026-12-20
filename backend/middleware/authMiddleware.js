import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

    if (!token) {
      return res.status(401).json({ message: 'Please sign in to continue' });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'Authentication configuration error' });
    }

    const data = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(data.id);

    if (!req.user) {
      return res.status(401).json({ message: 'Account unavailable' });
    }
    if (!req.user.isActive) {
      return res.status(403).json({ message: 'Your account is inactive. Please contact support.' });
    }

    return next();
  } catch {
    return res.status(401).json({ message: 'Session expired or invalid' });
  }
}

export const allow =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role)
      ? next()
      : res.status(403).json({ message: 'You do not have permission to do that' });
