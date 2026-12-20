import { Router } from 'express';
import {
  appointments,
  dashboard,
  doctors,
  toggle,
  toggleUserStatus,
  users
} from '../controllers/adminController.js';
import wrap from '../middleware/asyncHandler.js';
import { allow, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, allow('admin'));
router.get('/dashboard', wrap(dashboard));
router.get('/users', wrap(users));
router.put('/users/:id/status', wrap(toggleUserStatus));
router.get('/doctors', wrap(doctors));
router.put('/doctors/:id/status', wrap(toggle));
router.get('/appointments', wrap(appointments));

export default router;
