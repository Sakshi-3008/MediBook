import mongoose from 'mongoose';

function isTransactionUnsupportedError(error) {
  const message = String(error?.message || '');
  return (
    error?.code === 20 ||
    error?.codeName === 'IllegalOperation' ||
    /Transaction numbers are only allowed on a replica set/i.test(message) ||
    /sessions are not supported/i.test(message)
  );
}

/**
 * Runs database mutations inside a MongoDB transaction when supported by the deployment.
 * Falls back to executing without a session and invoking the compensating rollback on failure.
 */
export async function runWithTransactionFallback(
  work,
  rollback,
  startSession = () => mongoose.startSession()
) {
  let session;
  try {
    session = await startSession();
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    if (isTransactionUnsupportedError(error)) {
      try {
        return await work(null);
      } catch (innerError) {
        if (rollback) {
          await rollback(innerError);
        }
        throw innerError;
      }
    }
    throw error;
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
