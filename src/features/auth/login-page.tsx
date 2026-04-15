import { ScanlineOverlay } from './scanline-overlay'
import { LoginBranding } from './login-branding'
import { LoginTerminal } from './login-terminal'
import { LoginFooter } from './login-footer'

export function LoginPage() {
  return (
    <div className="bg-[var(--color-base)] text-[var(--color-on-surface)] overflow-hidden h-screen flex flex-col selection:bg-[var(--color-primary-container)] selection:text-[var(--color-on-primary-container)]">
      <ScanlineOverlay />

      <main className="relative z-10 flex-grow flex items-center justify-center px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 w-full max-w-6xl items-center">
          <LoginBranding />
          <LoginTerminal />
        </div>
      </main>

      <LoginFooter />
    </div>
  )
}
