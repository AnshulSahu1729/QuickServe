import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import { User } from './models/index.js'

dotenv.config()

// Demo staff accounts for local development & presentations.
// Override via server/.env (DEMO_MANAGER_EMAIL, DEMO_MANAGER_PASSWORD, etc.).
const USERS_SEED = [
  {
    name: 'Restaurant Manager',
    email: (process.env.DEMO_MANAGER_EMAIL || 'manager@quickserve.com').toLowerCase().trim(),
    password: process.env.DEMO_MANAGER_PASSWORD || 'Manager@2026',
    role: 'MANAGER',
  },
  {
    name: 'Kitchen Lead',
    email: (process.env.DEMO_KITCHEN_EMAIL || 'kitchen@quickserve.com').toLowerCase().trim(),
    password: process.env.DEMO_KITCHEN_PASSWORD || 'Kitchen@2026',
    role: 'KITCHEN',
  },
]

async function seedUsers() {
  try {
    await connectDB()
    await User.syncIndexes()

    for (const entry of USERS_SEED) {
      const passwordHash = await bcrypt.hash(entry.password, 10)
      await User.findOneAndUpdate(
        { email: entry.email },
        {
          $set: {
            name: entry.name,
            role: entry.role,
            passwordHash,
            isActive: true,
          },
        },
        { upsert: true, returnDocument: 'after', runValidators: true },
      )
      console.log(`Seeded user: ${entry.email} (role: ${entry.role})`)
    }

    console.log('Staff user seed complete (passwords stored as bcrypt hashes).')
  } catch (err) {
    console.error('User seed failed:', err)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

seedUsers()
