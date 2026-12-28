import { Router } from 'express'
import {
  adjustInventoryStock,
  createInventoryItem,
  deleteInventoryItem,
  getInventory,
  updateInventoryItem,
} from '../controllers/inventoryController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

const router = Router()
router.use(requireAuth, requireRole('ADMIN', 'MANAGER'))

router.get('/', getInventory)
router.post('/', createInventoryItem)
router.patch('/:id', updateInventoryItem)
router.post('/:id/adjust', adjustInventoryStock)
router.delete('/:id', deleteInventoryItem)

export default router
