import { createFileRoute, redirect } from '@tanstack/react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { useAuthStore } from '@/stores/auth-store'
import { api, getStoredToken, clearStoredToken } from '@/lib/api'
import type { User } from '@/types'

export const Route = createFileRoute('/_app')({
  beforeLoad: async () => {
    const { isAuthenticated, login } = useAuthStore.getState()

    if (!isAuthenticated) {
      const token = getStoredToken()
      if (token) {
        try {
          const res = await api.get<{ success: boolean; data: User }>('/api/auth/me')
          login(res.data)
          return
        } catch {
          clearStoredToken()
        }
      }

      // TanStack Router's redirect() returns a special signal object that is
      // intentionally thrown — not a standard Error. Suppress the rule here.
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({ to: '/login' })
    }
  },
  component: AppLayout,
})
