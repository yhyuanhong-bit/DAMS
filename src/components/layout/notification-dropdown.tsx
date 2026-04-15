import { useRef, useEffect } from 'react'
import { useNotificationStore } from '@/stores/notification-store'
import type { Notification } from '@/types'

interface NotificationDropdownProps {
  readonly open: boolean
  readonly onClose: () => void
}

const TYPE_CONFIG: Record<Notification['type'], { icon: string; color: string }> = {
  warning: { icon: 'warning', color: 'var(--color-secondary)' },
  success: { icon: 'check_circle', color: 'var(--color-primary)' },
  info: { icon: 'info', color: 'var(--color-outline)' },
  error: { icon: 'error', color: 'var(--color-error)' },
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function NotificationDropdown({ open, onClose }: NotificationDropdownProps) {
  const notifications = useNotificationStore((s) => s.notifications)
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead)
  const markAsRead = useNotificationStore((s) => s.markAsRead)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      ref={panelRef}
      className="absolute top-full right-0 mt-2 w-96 z-50 bg-[var(--color-surface)]/70 backdrop-blur-xl border border-[var(--color-outline-variant)]/20 shadow-2xl"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-outline-variant)]/15">
        <span className="text-[10px] font-headline font-bold tracking-[0.2em] text-[var(--color-primary)] uppercase">
          Notifications
        </span>
        <button
          type="button"
          onClick={() => markAllAsRead()}
          className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-outline)] hover:text-[var(--color-primary)] transition-colors"
        >
          Mark All Read
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[var(--color-outline)]">
            <span className="material-symbols-outlined text-2xl mb-2">notifications_off</span>
            <span className="text-xs uppercase tracking-wider">No notifications</span>
          </div>
        ) : (
          notifications.map((n) => {
            const cfg = TYPE_CONFIG[n.type]
            return (
              <div
                key={n.id}
                onClick={() => { if (!n.read) markAsRead(n.id) }}
                className={`flex gap-3 px-4 py-3 border-b border-[var(--color-outline-variant)]/10 cursor-pointer transition-colors hover:bg-[var(--color-surface-high)] ${
                  n.read ? 'opacity-60' : ''
                }`}
              >
                <span
                  className="material-symbols-outlined text-lg mt-0.5 shrink-0"
                  style={{ color: cfg.color }}
                >
                  {cfg.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--color-on-surface)] truncate">
                      {n.title}
                    </span>
                    {!n.read && (
                      <span className="inline-block w-1.5 h-1.5 bg-[var(--color-primary)] shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-[var(--color-outline)] mt-0.5 line-clamp-2">
                    {n.message}
                  </p>
                  <span className="text-[9px] text-[var(--color-outline)] mt-1 block font-mono">
                    {timeAgo(n.createdAt)}
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
