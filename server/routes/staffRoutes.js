import { Router } from 'express'
import {
  createStaff,
  deleteStaff,
  getStaff,
  updateRolePermissions,
  updateStaff,
} from '../controllers/staffController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

const router = Router()

// Kitchen needs read-only staff list to assign cooks to tickets
router.get('/', requireAuth, requireRole('ADMIN', 'MANAGER', 'KITCHEN'), getStaff)

// Manager/Admin only mutations
router.patch('/permissions', requireAuth, requireRole('ADMIN', 'MANAGER'), updateRolePermissions)
router.post('/', requireAuth, requireRole('ADMIN', 'MANAGER'), createStaff)
router.patch('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), updateStaff)
router.delete('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), deleteStaff)

export default router
