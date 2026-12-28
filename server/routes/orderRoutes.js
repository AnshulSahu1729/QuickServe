import { Router } from 'express'
import {
  createOrder,
  getOrderById,
  getOrders,
  updateOrder,
  updateOrderPayment,
  updateOrderStatus,
} from '../controllers/orderController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

const router = Router()

// Public: Customer places order, tracks order, settles bill
router.post('/', createOrder)
router.get('/:id', getOrderById)
router.patch('/:id/payment', updateOrderPayment)

// Protected: Kitchen KDS & Manager/Admin
router.get('/', requireAuth, requireRole('ADMIN', 'MANAGER', 'KITCHEN'), getOrders)
router.patch('/:id/status', requireAuth, requireRole('ADMIN', 'MANAGER', 'KITCHEN'), updateOrderStatus)
router.patch('/:id', requireAuth, requireRole('ADMIN', 'MANAGER', 'KITCHEN'), updateOrder)

export default router
