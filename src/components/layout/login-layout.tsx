interface LoginLayoutProps {
  readonly children: React.ReactNode
}

export function LoginLayout({ children }: LoginLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-base)]">
      <div className="relative w-full max-w-md p-8">
        <div className="absolute inset-0 mechanical-wipe opacity-30" />
        <div className="relative">{children}</div>
      </div>
    </div>
  )
}
