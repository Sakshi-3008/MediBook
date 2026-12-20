import { Router } from 'express';
import {
  login,
  me,
  register,
  updateProfile,
  uploadProfileImage
} from '../controllers/authController.js';
import wrap from '../middleware/asyncHandler.js';
import { protect } from '../middleware/authMiddleware.js';
import imageUpload from '../middleware/imageUpload.js';

const router = Router();

router.post('/register', wrap(register));
router.post('/login', wrap(login));
router.get('/me', protect, wrap(me));
router.put('/profile', protect, wrap(updateProfile));
router.post('/profile-image', protect, imageUpload.single('image'), wrap(uploadProfileImage));

export default router;
