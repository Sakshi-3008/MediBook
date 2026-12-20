import assert from 'node:assert/strict';
import test from 'node:test';
import { canTransition } from '../controllers/appointmentController.js';
import { isFutureSlot, isValidCalendarDate } from '../utils/clinicTime.js';
import { runWithTransactionFallback } from '../utils/transaction.js';
import { validateEmail, validateName, validatePhone } from '../utils/validation.js';

test('pending appointments can be confirmed or rejected', () => {
  assert.equal(canTransition('pending', 'confirmed'), true);
  assert.equal(canTransition('pending', 'rejected'), true);
});

test('confirmed appointments can only be completed', () => {
  assert.equal(canTransition('confirmed', 'completed'), true);
  assert.equal(canTransition('confirmed', 'rejected'), false);
  assert.equal(canTransition('confirmed', 'pending'), false);
});

test('completed, rejected, and cancelled appointments are terminal', () => {
  for (const status of ['completed', 'rejected', 'cancelled']) {
    assert.equal(canTransition(status, 'confirmed'), false);
    assert.equal(canTransition(status, 'rejected'), false);
    assert.equal(canTransition(status, 'completed'), false);
  }
  assert.equal(canTransition('pending', 'completed'), false);
});

test('booking time validation rejects past calendar days and past times today', () => {
  const now = { date: '2026-12-20', time: '15:30' };
  assert.equal(isFutureSlot('2026-12-19', '23:00', now), false);
  assert.equal(isFutureSlot('2026-12-20', '15:29', now), false);
  assert.equal(isFutureSlot('2026-12-20', '15:30', now), false);
  assert.equal(isFutureSlot('2026-12-20', '15:31', now), true);
  assert.equal(isFutureSlot('2026-12-21', '08:00', now), true);
});

test('calendar date validation rejects impossible dates', () => {
  assert.equal(isValidCalendarDate('2026-12-21'), true);
  assert.equal(isValidCalendarDate('2026-02-29'), false);
  assert.equal(isValidCalendarDate('2028-02-29'), true);
  assert.equal(isValidCalendarDate('2026-13-01'), false);
  assert.equal(isValidCalendarDate('2026-02-31'), false);
});

test('validation helpers normalize and reject invalid inputs', () => {
  assert.equal(validateEmail('  User@Example.COM '), 'user@example.com');
  assert.throws(() => validateEmail('not-an-email'), { status: 400 });

  assert.equal(validateName('  Dr. Aanya Patel  '), 'Dr. Aanya Patel');
  assert.throws(() => validateName(' '), { status: 400 });

  assert.equal(validatePhone(' +91 98765 43210 ', { required: true }), '+91 98765 43210');
  assert.throws(() => validatePhone('', { required: true }), { status: 400 });
  assert.throws(() => validatePhone('123', { required: true }), { status: 400 });
});

test('runWithTransactionFallback invokes rollback when standalone fallback fails', async () => {
  let rolledBack = false;
  let attempts = 0;
  const fakeStartSession = async () => ({
    async withTransaction(fn) {
      await fn();
    },
    async endSession() {}
  });

  await assert.rejects(
    () =>
      runWithTransactionFallback(
        async () => {
          attempts += 1;
          if (attempts === 1) {
            throw Object.assign(
              new Error('Transaction numbers are only allowed on a replica set member'),
              { code: 20 }
            );
          }
          throw new Error('Write failed in standalone mode');
        },
        async () => {
          rolledBack = true;
        },
        fakeStartSession
      ),
    /Write failed in standalone mode/
  );
  assert.equal(attempts, 2);
  assert.equal(rolledBack, true);
});
