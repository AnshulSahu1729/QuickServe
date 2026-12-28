import mongoose from 'mongoose'

const appConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    settings: {
      hotelName: { type: String, default: 'QuickServe' },
      tagline: { type: String, default: 'Fine Dining · Est. 2026' },
      address: { type: String, default: '' },
      phone: { type: String, default: '' },
      email: { type: String, default: 'manager@quickserve.com' },
      restaurantName: { type: String, default: 'QuickServe Dining' },
      restaurantHours: { type: String, default: '11:00 AM – 11:30 PM' },
      wifiName: { type: String, default: 'QuickServe_Guest' },
      wifiPassword: { type: String, default: 'DineInLuxury2026' },
      logoUrl: { type: String, default: '' },
      currency: { type: String, default: 'INR' },
      taxRate: { type: Number, default: 0 },
      serviceChargeRate: { type: Number, default: 0 },
      adminName: { type: String, default: 'Restaurant Manager' },
      adminPhone: { type: String, default: '' },
      adminEmail: { type: String, default: 'manager@quickserve.com' },
      googleReviewUrl: { type: String, default: 'https://www.google.com/maps' },
      autoAcceptOrders: { type: Boolean, default: false },
      soundAlerts: { type: Boolean, default: true },
      showUnavailableOnMenu: { type: Boolean, default: true },
      dateFormat: { type: String, default: 'DD MMM YYYY' },
      acceptOnlineOrders: { type: Boolean, default: true },
    },
    whatsapp: {
      enabled: { type: Boolean, default: false },
      businessPhone: { type: String, default: '' },
      newOrderAlerts: { type: Boolean, default: true },
      kitchenReadyAlerts: { type: Boolean, default: true },
      lowStockAlerts: { type: Boolean, default: true },
      dailySalesSummary: { type: Boolean, default: false },
    },
    rolePermissions: {
      type: mongoose.Schema.Types.Mixed,
      default: {
        'Owner / Admin': {
          dashboard: true, orders: true, menu: true, inventory: true,
          tables: true, halls: true, qrCodes: true, staff: true, reports: true, settings: true,
        },
        Manager: {
          dashboard: true, orders: true, menu: true, inventory: true,
          tables: true, halls: true, qrCodes: true, staff: false, reports: true, settings: false,
        },
        Chef: {
          dashboard: false, orders: true, menu: false, inventory: true,
          tables: false, halls: false, qrCodes: false, staff: false, reports: false, settings: false,
        },
        'Kitchen Helper': {
          dashboard: false, orders: true, menu: false, inventory: false,
          tables: false, halls: false, qrCodes: false, staff: false, reports: false, settings: false,
        },
        Waiter: {
          dashboard: false, orders: true, menu: false, inventory: false,
          tables: true, halls: false, qrCodes: false, staff: false, reports: false, settings: false,
        },
        Cashier: {
          dashboard: true, orders: true, menu: false, inventory: false,
          tables: true, halls: false, qrCodes: false, staff: false, reports: true, settings: false,
        },
      },
    },
  },
  { timestamps: true },
)

const AppConfig = mongoose.model('AppConfig', appConfigSchema)
export default AppConfig
