import { createFileRoute, redirect } from '@tanstack/react-router'
import { AppLayout } from '@/components/layout/app-layout'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import type { User } from '@/types'

export const Route = createFileRoute('/_app')({
  beforeLoad: async () => {
    const { isAuthenticated, login } = useAuthStore.getState()

    if (!isAuthenticated) {
      if (import.meta.env.VITE_ENABLE_MSW === 'true') {
        try {
          const res = await api.get<{ success: boolean; data: User }>('/api/auth/me')
          login(res.data)
          return
        } catch {
          // fall through to redirect
        }
      }

      throw redirect({ to: '/login' })
    }
  },
  component: AppLayout,
})
