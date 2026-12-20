import { Router } from 'express';
import { book, cancel, doctorAppointments, mine, status } from '../controllers/appointmentController.js';
import wrap from '../middleware/asyncHandler.js';
import { allow, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', protect, allow('patient'), wrap(book));
router.get('/my', protect, allow('patient'), wrap(mine));
router.get('/doctor', protect, allow('doctor'), wrap(doctorAppointments));
router.put('/:id/status', protect, allow('doctor'), wrap(status));
router.put('/:id/cancel', protect, allow('patient'), wrap(cancel));

export default router;
