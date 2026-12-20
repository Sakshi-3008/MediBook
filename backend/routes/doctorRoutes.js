import { Router } from 'express';
import { dashboard, detail, list, profile, uploadPhoto } from '../controllers/doctorController.js';
import wrap from '../middleware/asyncHandler.js';
import { allow, protect } from '../middleware/authMiddleware.js';
import imageUpload from '../middleware/imageUpload.js';

const router = Router();

router.get('/', wrap(list));
router.put('/profile', protect, allow('doctor'), wrap(profile));
router.post('/profile-image', protect, allow('doctor'), imageUpload.single('image'), wrap(uploadPhoto));
router.get('/dashboard', protect, allow('doctor'), wrap(dashboard));
router.get('/:id', wrap(detail));

export default router;
