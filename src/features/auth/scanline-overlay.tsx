export function ScanlineOverlay() {
  return (
    <>
      <div className="fixed inset-0 z-0 opacity-20 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--color-surface-highest),var(--color-base),var(--color-base))]" />
      </div>
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden opacity-10">
        <div className="w-full h-1 bg-[var(--color-primary-container)]/30 blur-sm absolute top-0 animate-scan" />
      </div>
    </>
  )
}
