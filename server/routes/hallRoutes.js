import { Router } from 'express'
import {
  createHall,
  createHallBooking,
  deleteHall,
  deleteHallBooking,
  getHallsData,
  updateHall,
  updateHallBooking,
} from '../controllers/hallController.js'
import { requireAuth, requireRole } from '../middleware/authMiddleware.js'

export const hallRouter = Router()
hallRouter.use(requireAuth, requireRole('ADMIN', 'MANAGER'))
hallRouter.get('/', getHallsData)
hallRouter.post('/', createHall)
hallRouter.patch('/:id', updateHall)
hallRouter.delete('/:id', deleteHall)

export const hallBookingRouter = Router()
hallBookingRouter.use(requireAuth, requireRole('ADMIN', 'MANAGER'))
hallBookingRouter.post('/', createHallBooking)
hallBookingRouter.patch('/:id', updateHallBooking)
hallBookingRouter.delete('/:id', deleteHallBooking)

export default hallRouter
