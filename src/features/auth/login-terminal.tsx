import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import { useNotificationStore } from '@/stores/notification-store'
import { api, setStoredToken } from '@/lib/api'
import type { User } from '@/types'

export function LoginTerminal() {
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const addNotification = useNotificationStore((s) => s.addNotification)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await api.post<{ success: boolean; data: { token: string; user: User } }>('/api/auth/login', {
        username,
        password,
      })
      setStoredToken(res.data.token)
      login(res.data.user)
      navigate({ to: '/' })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="col-span-1 lg:col-span-7 flex justify-center lg:justify-end">
      <div className="glass-panel w-full max-w-md border border-[var(--color-outline-variant)]/30 mechanical-wipe p-8 lg:p-12 relative">
        {/* Corner brackets */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[var(--color-primary)]" />
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[var(--color-primary)]" />

        <div className="mb-10 flex items-center justify-between">
          <div>
            <h2 className="font-headline text-2xl font-bold tracking-tight text-[var(--color-on-surface)]">
              {t('secureGateway')}
            </h2>
            <p className="text-[var(--color-outline)] text-xs uppercase tracking-[0.3em] font-medium mt-1">
              {t('authorizedOnly')}
            </p>
          </div>
          <span
            className="material-symbols-outlined text-[var(--color-primary)] text-4xl"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            lock
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest pl-1">
              {t('username')}
            </label>
            <Input
              icon="badge"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="GID-XXXX-XXXX"
              autoComplete="username"
              className="bg-[var(--color-surface-lowest)] px-10 py-4"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-widest pl-1">
              {t('password')}
            </label>
            <Input
              icon="key"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              autoComplete="current-password"
              className="bg-[var(--color-surface-lowest)] px-10 py-4"
            />
          </div>

          {/* Biometric placeholder */}
          <div className="cursor-not-allowed border border-dashed border-[var(--color-outline)]/30 bg-[var(--color-surface-lowest)]/50 p-6 flex flex-col items-center justify-center gap-3 opacity-50">
            <span className="material-symbols-outlined text-3xl text-[var(--color-outline-variant)]">
              fingerprint
            </span>
            <div className="text-center">
              <p className="text-[10px] text-[var(--color-outline)] uppercase tracking-widest font-bold">
                {t('biometric')}
              </p>
              <p className="text-[9px] text-[var(--color-outline-variant)] mt-1">
                {t('biometricHint')}
              </p>
            </div>
          </div>

          {error ? (
            <div className="text-xs text-[var(--color-error)] text-center">{error}</div>
          ) : null}

          <div className="pt-4 flex flex-col gap-4">
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-container)] text-[var(--color-on-primary)] font-headline font-black py-5 uppercase tracking-[0.4em] shadow-[0_0_20px_rgba(0,229,255,0.2)] hover:shadow-[0_0_30px_rgba(0,229,255,0.4)]"
              icon="arrow_forward"
            >
              {loading ? t('authenticating') : t('initiateLogin')}
            </Button>

            <div className="flex justify-between items-center text-[10px] uppercase tracking-widest">
              <button
                type="button"
                onClick={() => {
                  addNotification({
                    id: `cred-recovery-${Date.now()}`,
                    title: 'Credential Recovery',
                    message: '請聯繫系統管理員重置密碼 / Please contact system administrator',
                    type: 'info',
                    read: false,
                    createdAt: new Date().toISOString(),
                  })
                }}
                className="text-[var(--color-outline-variant)] hover:text-[var(--color-primary)] transition-colors"
              >
                {t('credentialRecovery')}
              </button>
              <button
                type="button"
                onClick={() => {
                  addNotification({
                    id: `sso-direct-${Date.now()}`,
                    title: 'SSO Service',
                    message: 'SSO 服務尚未啟用 / SSO service not yet enabled',
                    type: 'warning',
                    read: false,
                    createdAt: new Date().toISOString(),
                  })
                }}
                className="text-[var(--color-outline-variant)] hover:text-[var(--color-primary)] transition-colors"
              >
                {t('ssoDirect')}
              </button>
            </div>
          </div>
        </form>

        <div className="mt-10 border-t border-[var(--color-outline-variant)]/10 pt-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-[var(--color-secondary)] text-sm">warning</span>
          <p className="text-[9px] text-[var(--color-outline)] leading-tight uppercase">
            {t('securityWarning')}
          </p>
        </div>
      </div>
    </div>
  )
}
