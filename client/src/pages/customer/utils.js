const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatPrice(amount) {
  const num = Number(amount)
  if (!Number.isFinite(num)) return '₹0'
  return currencyFormatter.format(num)
}

// Subtle dietary indicator heuristic for visual fine-dining cue on the menu
const NON_VEG_KEYWORDS = [
  'chicken',
  'murgh',
  'gosht',
  'mutton',
  'lamb',
  'fish',
  'prawn',
  'egg',
  'beef',
  'kebab',
  'kabab',
  'angara',
  'lollipop',
  'tandoori',
]

export function getDietaryType(item) {
  if (item?.dietaryType === 'veg' || item?.dietaryType === 'non-veg') {
    return item.dietaryType
  }
  const category = (item?.category || '').toLowerCase()
  const name = (item?.name || '').toLowerCase()
  const description = (item?.description || '').toLowerCase()

  if (category.includes('non veg') || category === 'egg') return 'non-veg'
  if (category.includes('veg') || category.includes('dals') || category.includes('mitthas')) {
    return 'veg'
  }
  if (category.includes('chiller') || category.includes('bread') || category.includes('rice classic')) {
    return 'veg'
  }

  // Fallback keyword scan for mixed categories (Biryani, Soup, Rice & Noodles, Party Pack)
  if (name.includes('veg ') || name.includes('(veg') || name.includes('paneer')) return 'veg'
  if (NON_VEG_KEYWORDS.some((kw) => name.includes(kw))) return 'non-veg'
  if (name.includes('vegetable') || description.includes('vegetarian')) return 'veg'
  return 'veg'
}

export function formatOrderTime(isoString) {
  if (!isoString) return ''
  try {
    return new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(isoString))
  } catch {
    return ''
  }
}

export const ORDER_STEPS = [
  {
    key: 'RECEIVED',
    label: 'Order Received',
    shortLabel: 'Received',
    headline: 'Your order has reached the kitchen',
    description: 'Our culinary team is reviewing your selections and preparing to begin.',
  },
  {
    key: 'PREPARING',
    label: 'Being Prepared',
    shortLabel: 'Preparing',
    headline: 'Your dishes are being prepared',
    description: 'Crafted fresh to order by our chefs. Feel free to add anything else anytime.',
  },
  {
    key: 'READY',
    label: 'Order Ready',
    shortLabel: 'Ready',
    headline: 'Your order is complete & ready',
    description: 'Fresh from the kitchen and ready to be enjoyed at your table.',
  },
  {
    key: 'SERVED',
    label: 'Served',
    shortLabel: 'Served',
    headline: 'Served — Bon Appétit',
    description: 'We hope you enjoy every bite. You may settle your bill or order something else.',
  },
]

export function isOrderComplete(orderStatus) {
  return orderStatus === 'READY' || orderStatus === 'SERVED' || orderStatus === 'COMPLETED'
}

// Default restaurant WiFi details for the One-Tap Services modal (MVP)
export const RESTAURANT_WIFI = {
  network: 'QuickServe_Guest',
  password: 'DineInLuxury2026',
}

// Neutral Google Review link placeholder (update with real Place ID before live demo)
export const GOOGLE_REVIEW_URL = 'https://www.google.com/maps'
