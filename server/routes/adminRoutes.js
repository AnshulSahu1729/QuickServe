import { Router } from 'express'
import {
  deleteNotification,
  getDashboardStats,
  getNotifications,
  getReportsData,
  getSettings,
  markAllNotificationsRead,
  markNotificationRead,
  updateSettings,
  updateWhatsAppSettings,
} from '../controllers/adminController.js'
import {
  getQrCodes,
  regenerateQrToken,
  toggleQrActive,
} from '../controllers/tableController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

export const adminRouter = Router()
adminRouter.use(requireAuth, requireRole('ADMIN', 'MANAGER'))
adminRouter.get('/dashboard', getDashboardStats)
adminRouter.get('/reports', getReportsData)

export const qrRouter = Router()
qrRouter.use(requireAuth, requireRole('ADMIN', 'MANAGER'))
qrRouter.get('/', getQrCodes)
qrRouter.patch('/:targetId/active', toggleQrActive)
qrRouter.post('/:targetId/regenerate', regenerateQrToken)

export const notificationRouter = Router()
notificationRouter.use(requireAuth, requireRole('ADMIN', 'MANAGER'))
notificationRouter.get('/', getNotifications)
notificationRouter.patch('/read-all', markAllNotificationsRead)
notificationRouter.patch('/whatsapp', updateWhatsAppSettings)
notificationRouter.patch('/:id/read', markNotificationRead)
notificationRouter.delete('/:id', deleteNotification)

export const settingsRouter = Router()
settingsRouter.use(requireAuth, requireRole('ADMIN', 'MANAGER'))
settingsRouter.get('/', getSettings)
settingsRouter.patch('/', updateSettings)

export default adminRouter
