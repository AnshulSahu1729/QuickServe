import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'

export const AUTH_COOKIE_NAME = 'qs_token'

function parseCookies(cookieHeader) {
  const cookies = {}
  if (!cookieHeader) return cookies
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    cookies[key] = decodeURIComponent(val)
  }
  return cookies
}

function extractToken(req) {
  const authHeader = req.headers.authorization
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  const cookies = parseCookies(req.headers.cookie)
  return cookies[AUTH_COOKIE_NAME] || null
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be set in server/.env (at least 16 characters)')
  }
  return secret
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req)
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please sign in.' })
    }

    let payload
    try {
      payload = jwt.verify(token, getJwtSecret())
    } catch {
      return res.status(401).json({ message: 'Session expired or invalid. Please sign in again.' })
    }

    const user = await User.findById(payload.sub)
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Account is inactive or no longer exists.' })
    }

    req.user = user
    return next()
  } catch (err) {
    console.error('Auth middleware error:', err.message)
    return res.status(500).json({ message: 'Authentication check failed.' })
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' })
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to access this resource.' })
    }
    return next()
  }
}
