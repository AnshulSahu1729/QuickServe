import { Router } from 'express'
import {
  createTable,
  deleteTable,
  getTableByToken,
  getTables,
  scanTableQr,
  updateTable,
} from '../controllers/tableController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

const router = Router()

// Public: Customer QR code scanner verification & direct token resolution
router.post('/scan', scanTableQr)
router.get('/:token', getTableByToken)

// Admin / Manager table management
router.get('/', requireAuth, requireRole('ADMIN', 'MANAGER'), getTables)
router.post('/', requireAuth, requireRole('ADMIN', 'MANAGER'), createTable)
router.patch('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), updateTable)
router.delete('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), deleteTable)

export default router
