import { Server } from 'socket.io'

let ioInstance = null

export function initOrderSocket(httpServer, clientUrl) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      credentials: true,
    },
  })

  ioInstance.on('connection', (socket) => {
    socket.on('join-table', (tableId) => {
      if (!tableId) return
      socket.join(`table_${tableId}`)
    })

    socket.on('join-kitchen', () => {
      socket.join('kitchen')
    })

    socket.on('join-admin', () => {
      socket.join('admin')
    })

    socket.on('leave-table', (tableId) => {
      if (!tableId) return
      socket.leave(`table_${tableId}`)
    })
  })

  return ioInstance
}

export function getIO() {
  return ioInstance
}

export function emitNewOrder(order) {
  if (!ioInstance || !order) return
  ioInstance.to('kitchen').to('admin').emit('new-order', order)
}

export function emitOrderStatusUpdated(order) {
  if (!ioInstance || !order) return
  const tableId = String(order.tableId || '')
  if (tableId) {
    ioInstance.to(`table_${tableId}`).emit('order-status-updated', order)
  }
  ioInstance.to('kitchen').to('admin').emit('order-status-updated', order)
}

export function emitWaiterRequest(request) {
  if (!ioInstance || !request) return
  ioInstance.to('kitchen').to('admin').emit('waiter-request', request)
}

export function emitWaiterRequestResolved(request) {
  if (!ioInstance || !request) return
  ioInstance.to('kitchen').to('admin').emit('waiter-request-resolved', request)
}

export function emitMenuUpdated(payload = {}) {
  if (!ioInstance) return
  ioInstance.emit('menu-updated', payload)
}

export function emitNotification(notification) {
  if (!ioInstance || !notification) return
  ioInstance.to('admin').emit('admin-notification', notification)
}
