import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'quickserve_customer_session_v1'

const DEFAULT_SESSION = {
  table: null,
  cart: [], // [{ menuItemId, name, price, category, prepTime, quantity }]
  activeOrderIds: [],
  specialInstructions: '',
}

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SESSION
    const parsed = JSON.parse(raw)
    return {
      table: parsed.table || null,
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      activeOrderIds: Array.isArray(parsed.activeOrderIds) ? parsed.activeOrderIds : [],
      specialInstructions:
        typeof parsed.specialInstructions === 'string' ? parsed.specialInstructions : '',
    }
  } catch {
    return DEFAULT_SESSION
  }
}

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [session, setSession] = useState(loadSession)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch {
      // Ignore storage quota issues
    }
  }, [session])

  const setActiveTable = useCallback((table) => {
    setSession((prev) => {
      if (prev.table?.qrToken === table?.qrToken && prev.table?._id === table?._id) {
        return prev
      }
      return {
        ...prev,
        table,
      }
    })
  }, [])

  const addItem = useCallback((item) => {
    if (!item || item.isAvailable === false) return
    setSession((prev) => {
      const existing = prev.cart.find((entry) => entry.menuItemId === item._id)
      const nextCart = existing
        ? prev.cart.map((entry) =>
            entry.menuItemId === item._id
              ? { ...entry, quantity: entry.quantity + 1 }
              : entry,
          )
        : [
            ...prev.cart,
            {
              menuItemId: item._id,
              name: item.name,
              price: item.price,
              category: item.category || '',
              prepTime: item.prepTime || 15,
              quantity: 1,
            },
          ]
      return { ...prev, cart: nextCart }
    })
  }, [])

  const updateQuantity = useCallback((menuItemId, quantity) => {
    setSession((prev) => {
      const nextQty = Number(quantity)
      if (!Number.isFinite(nextQty) || nextQty <= 0) {
        return {
          ...prev,
          cart: prev.cart.filter((entry) => entry.menuItemId !== menuItemId),
        }
      }
      return {
        ...prev,
        cart: prev.cart.map((entry) =>
          entry.menuItemId === menuItemId ? { ...entry, quantity: nextQty } : entry,
        ),
      }
    })
  }, [])

  const removeItem = useCallback((menuItemId) => {
    setSession((prev) => ({
      ...prev,
      cart: prev.cart.filter((entry) => entry.menuItemId !== menuItemId),
    }))
  }, [])

  const setSpecialInstructions = useCallback((text) => {
    setSession((prev) => ({
      ...prev,
      specialInstructions: String(text || '').slice(0, 250),
    }))
  }, [])

  const clearCart = useCallback(() => {
    setSession((prev) => ({ ...prev, cart: [], specialInstructions: '' }))
  }, [])

  const clearSessionOrders = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      cart: [],
      activeOrderIds: [],
      specialInstructions: '',
    }))
  }, [])

  const registerOrder = useCallback((orderId) => {
    setSession((prev) => {
      if (!orderId || prev.activeOrderIds.includes(orderId)) return prev
      return {
        ...prev,
        activeOrderIds: [orderId, ...prev.activeOrderIds],
      }
    })
  }, [])

  const getItemQuantity = useCallback(
    (menuItemId) => {
      const entry = session.cart.find((item) => item.menuItemId === menuItemId)
      return entry ? entry.quantity : 0
    },
    [session.cart],
  )

  const totalItems = useMemo(
    () => session.cart.reduce((sum, item) => sum + item.quantity, 0),
    [session.cart],
  )

  const subtotal = useMemo(
    () => session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [session.cart],
  )

  const value = useMemo(
    () => ({
      table: session.table,
      cart: session.cart,
      activeOrderIds: session.activeOrderIds,
      latestOrderId: session.activeOrderIds[0] || null,
      specialInstructions: session.specialInstructions,
      totalItems,
      subtotal,
      setActiveTable,
      addItem,
      updateQuantity,
      removeItem,
      setSpecialInstructions,
      clearCart,
      clearSessionOrders,
      registerOrder,
      getItemQuantity,
    }),
    [
      session,
      totalItems,
      subtotal,
      setActiveTable,
      addItem,
      updateQuantity,
      removeItem,
      setSpecialInstructions,
      clearCart,
      clearSessionOrders,
      registerOrder,
      getItemQuantity,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return ctx
}
