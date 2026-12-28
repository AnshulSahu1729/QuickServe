import { Router } from 'express'
import {
  createServiceRequest,
  getServiceRequests,
  resolveServiceRequest,
} from '../controllers/serviceRequestController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

const router = Router()

// Public: Customer Call Waiter / Request Bill
router.post('/', createServiceRequest)

// Protected: Kitchen KDS & Manager/Admin
router.get('/', requireAuth, requireRole('ADMIN', 'MANAGER', 'KITCHEN'), getServiceRequests)
router.patch('/:id/resolve', requireAuth, requireRole('ADMIN', 'MANAGER', 'KITCHEN'), resolveServiceRequest)

export default router
