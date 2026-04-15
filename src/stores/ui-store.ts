import { create } from 'zustand'

interface UiState {
  readonly sidebarCollapsed: boolean
  readonly sidebarMobileOpen: boolean
  readonly searchOpen: boolean
  readonly toggleSidebar: () => void
  readonly setSidebarMobileOpen: (open: boolean) => void
  readonly setSearchOpen: (open: boolean) => void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  sidebarMobileOpen: false,
  searchOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarMobileOpen: (sidebarMobileOpen) => set({ sidebarMobileOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
}))
