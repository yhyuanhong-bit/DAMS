import { create } from 'zustand'
import type { Notification } from '@/types'

interface NotificationState {
  readonly notifications: readonly Notification[]
  readonly unreadCount: number
  readonly addNotification: (notification: Notification) => void
  readonly markAsRead: (id: string) => void
  readonly markAllAsRead: () => void
  readonly removeNotification: (id: string) => void
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,
  addNotification: (notification) =>
    set((s) => ({
      notifications: [notification, ...s.notifications],
      unreadCount: s.unreadCount + 1,
    })),
  markAsRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, s.unreadCount - 1),
    })),
  markAllAsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    })),
  removeNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
      unreadCount: s.notifications.find((n) => n.id === id && !n.read)
        ? s.unreadCount - 1
        : s.unreadCount,
    })),
}))
