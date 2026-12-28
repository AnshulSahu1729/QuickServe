import { Router } from 'express'
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getAdminMenu,
  getMenu,
  updateCategory,
  updateMenuItem,
} from '../controllers/menuController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

const menuRouter = Router()
// Public: Customer menu
menuRouter.get('/', getMenu)
// Admin / Manager
menuRouter.get('/admin', requireAuth, requireRole('ADMIN', 'MANAGER'), getAdminMenu)
menuRouter.post('/', requireAuth, requireRole('ADMIN', 'MANAGER'), createMenuItem)
menuRouter.patch('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), updateMenuItem)
menuRouter.delete('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), deleteMenuItem)

export const categoryRouter = Router()
categoryRouter.post('/', requireAuth, requireRole('ADMIN', 'MANAGER'), createCategory)
categoryRouter.patch('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), updateCategory)
categoryRouter.delete('/:id', requireAuth, requireRole('ADMIN', 'MANAGER'), deleteCategory)

export default menuRouter
