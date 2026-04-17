import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'

const JWT_SECRET = (() => {
  const s = process.env.JWT_SECRET
  if (!s) {
    throw new Error('JWT_SECRET is required (set in environment). Generate one with: openssl rand -base64 48')
  }
  if (s.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters')
  }
  return s
})()
const TOKEN_EXPIRY_SECONDS = 24 * 60 * 60 // 24h

export interface TokenPayload {
  readonly userId: string
  readonly role: string
  readonly jti: string
  readonly exp: number
}

export interface IssuedToken {
  readonly token: string
  readonly jti: string
  readonly expiresAt: Date
}

/**
 * Sign a new JWT. Each token gets a unique `jti` so individual tokens can be
 * revoked via the RevokedToken table even though the secret is shared.
 */
export function generateToken(userId: string, role: string): IssuedToken {
  const jti = randomUUID()
  const token = jwt.sign({ userId, role, jti }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY_SECONDS })
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_SECONDS * 1000)
  return { token, jti, expiresAt }
}

/**
 * Verify and decode a JWT. Returns null for invalid/expired tokens.
 * Does NOT check the revocation blacklist — callers (middleware) must do that.
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & {
      userId: string
      role: string
      jti?: string
    }
    if (!decoded.userId || !decoded.role || !decoded.jti || typeof decoded.exp !== 'number') {
      return null
    }
    return { userId: decoded.userId, role: decoded.role, jti: decoded.jti, exp: decoded.exp }
  } catch {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
