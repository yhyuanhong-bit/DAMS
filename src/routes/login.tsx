import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { LoginLayout } from '@/components/layout/login-layout'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import type { User } from '@/types'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await api.post<{ success: boolean; data: User }>('/api/auth/login', {
        username,
        password,
      })
      login(res.data)
      navigate({ to: '/' })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <LoginLayout>
      <div className="space-y-8">
        <div className="text-center space-y-2">
          <span className="material-symbols-outlined text-[48px] text-[var(--color-primary-container)]">
            hub
          </span>
          <h1 className="font-headline text-2xl font-semibold text-[var(--color-primary)]">
            {t('loginTitle')}
          </h1>
          <p className="text-sm text-[var(--color-on-surface-variant)]">
            {t('loginSubtitle')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input
            label={t('username')}
            icon="person"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
            autoComplete="username"
          />
          <Input
            label={t('password')}
            icon="lock"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />

          {error ? (
            <div className="text-xs text-[var(--color-error)] text-center">{error}</div>
          ) : null}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t('login') + '...' : t('login')}
          </Button>
        </form>

        <div className="text-center text-[10px] text-[var(--color-outline)] font-mono">
          DEV: admin / admin
        </div>
      </div>
    </LoginLayout>
  )
}
