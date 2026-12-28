import { Router } from 'express'
import { changePassword, getMe, login, logout } from '../controllers/authController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

// Public auth actions (intentionally NO /register route — confidential staff-only access)
router.post('/login', login)
router.post('/logout', logout)

// Protected session & password update
router.get('/me', requireAuth, getMe)
router.post('/change-password', requireAuth, changePassword)

export default router
