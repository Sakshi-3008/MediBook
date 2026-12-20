import { Router } from 'express';
import { add, byDoctor, mine, remove } from '../controllers/availabilityController.js';
import wrap from '../middleware/asyncHandler.js';
import { allow, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', protect, allow('doctor'), wrap(add));
router.get('/mine', protect, allow('doctor'), wrap(mine));
router.get('/:doctorId', wrap(byDoctor));
router.delete('/:id', protect, allow('doctor'), wrap(remove));

export default router;
