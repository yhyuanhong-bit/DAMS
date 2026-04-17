import { prisma } from '../db.js'

const HOUR_MS = 60 * 60 * 1000

/**
 * Prune RevokedToken rows whose JWTs are already past their natural expiry.
 * The token can't be used anyway (verifyToken would reject on exp), so the
 * blacklist entry serves no purpose. Runs once per process on boot, then
 * every hour while the process lives.
 *
 * Deliberately non-blocking: the server accepts traffic before the first sweep
 * completes. Errors are logged and swallowed — a failed cleanup doesn't break
 * request handling.
 */
export function scheduleRevokedTokenCleanup(): void {
  const run = async () => {
    try {
      const result = await prisma.revokedToken.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      })
      if (result.count > 0) {
        console.log(`[token-cleanup] pruned ${result.count} expired revocations`)
      }
    } catch (err) {
      console.error('[token-cleanup] sweep failed', err)
    }
  }

  // Fire once on boot (not awaited — don't block startup).
  void run()

  // Then every hour. unref() so the timer doesn't hold the process open on shutdown.
  const timer = setInterval(() => { void run() }, HOUR_MS)
  timer.unref()
}
