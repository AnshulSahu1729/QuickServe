import http from 'node:http'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { connectDB } from './config/db.js'
import { initOrderSocket } from './sockets/orderSocket.js'
import { getPublicSettings } from './controllers/adminController.js'
import authRoutes from './routes/authRoutes.js'
import tableRoutes from './routes/tableRoutes.js'
import menuRoutes, { categoryRouter } from './routes/menuRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import serviceRequestRoutes from './routes/serviceRequestRoutes.js'
import inventoryRoutes from './routes/inventoryRoutes.js'
import hallRoutes, { hallBookingRouter } from './routes/hallRoutes.js'
import staffRoutes from './routes/staffRoutes.js'
import adminRoutes, {
  notificationRouter,
  qrRouter,
  settingsRouter,
} from './routes/adminRoutes.js'

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT) || 5000
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  }),
)
app.use(express.json())

// Health check
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'QuickServe API' })
})

// Public guest settings (hotel name, WiFi info, review link)
app.get('/api/public/settings', getPublicSettings)

// Core Playbook API routes
app.use('/api/auth', authRoutes)
app.use('/api/tables', tableRoutes)
app.use('/api/menu', menuRoutes)
app.use('/api/categories', categoryRouter)
app.use('/api/orders', orderRoutes)
app.use('/api/service-requests', serviceRequestRoutes)

// Admin operational modules
app.use('/api/inventory', inventoryRoutes)
app.use('/api/halls', hallRoutes)
app.use('/api/hall-bookings', hallBookingRouter)
app.use('/api/qr-codes', qrRouter)
app.use('/api/staff', staffRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationRouter)
app.use('/api/settings', settingsRouter)

// 404 fallback for unknown API routes
app.use((_req, res) => {
  res.status(404).json({ message: 'API route not found.' })
})

// Global Express error handler (never crash on malformed JSON, etc.)
app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err.message)
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' })
})

const server = http.createServer(app)
initOrderSocket(server, CLIENT_URL)

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.error('Missing or weak JWT_SECRET in server/.env (minimum 16 characters).')
    process.exit(1)
  }

  await connectDB()
  server.listen(PORT, () => {
    console.log(`QuickServe API + Socket.IO running on http://localhost:${PORT}`)
  })
}

startServer()
