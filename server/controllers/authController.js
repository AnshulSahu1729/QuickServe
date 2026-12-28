import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'
import { AUTH_COOKIE_NAME, getJwtSecret } from '../middleware/authMiddleware.js'

const COOKIE_MAX_AGE_MS = 12 * 60 * 60 * 1000 // 12 hours

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  }
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: COOKIE_MAX_AGE_MS,
    path: '/',
  })
}

// POST /api/auth/login
// Note: No public register endpoint exists by design — Manager/Kitchen accounts are staff-only.
export async function login(req, res) {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim()
    const password = String(req.body?.password || '')

    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter both email and password.' })
    }

    const user = await User.findOne({ email }).select('+passwordHash')
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash)
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }

    const token = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      getJwtSecret(),
      { expiresIn: '12h' },
    )

    user.lastLoginAt = new Date()
    await user.save()

    setAuthCookie(res, token)
    return res.status(200).json({ user: sanitizeUser(user) })
  } catch (err) {
    console.error('Login error:', err.message)
    return res.status(500).json({ message: 'Unable to sign in right now. Please try again.' })
  }
}

// POST /api/auth/logout
export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })
  return res.status(200).json({ message: 'Signed out successfully.' })
}

// GET /api/auth/me
export async function getMe(req, res) {
  try {
    return res.status(200).json({ user: sanitizeUser(req.user) })
  } catch (err) {
    console.error('GetMe error:', err.message)
    return res.status(500).json({ message: 'Failed to load account.' })
  }
}

// POST /api/auth/change-password
export async function changePassword(req, res) {
  try {
    const currentPassword = String(req.body?.currentPassword || '')
    const newPassword = String(req.body?.newPassword || '')

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' })
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' })
    }

    const user = await User.findById(req.user._id).select('+passwordHash')
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' })
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' })
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10)
    await user.save()
    return res.status(200).json({ message: 'Password updated successfully.' })
  } catch (err) {
    console.error('changePassword error:', err.message)
    return res.status(500).json({ message: 'Failed to update password.' })
  }
}
