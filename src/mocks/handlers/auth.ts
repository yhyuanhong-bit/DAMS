import { http, HttpResponse } from 'msw'
import type { User } from '@/types'

const mockUser: User = {
  id: 'usr-001',
  username: 'admin',
  displayName: '系統管理員',
  email: 'admin@gidc.example.com',
  role: 'admin',
  orgId: 'org-001',
  lastLogin: '2026-04-15T08:30:00Z',
}

export const authHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as { username?: string; password?: string }

    if (body.username === 'admin' && body.password === 'admin') {
      return HttpResponse.json({ success: true, data: mockUser })
    }

    return HttpResponse.json(
      { success: false, error: 'Invalid credentials' },
      { status: 401 },
    )
  }),

  http.get('/api/auth/me', () => {
    return HttpResponse.json({ success: true, data: mockUser })
  }),

  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ success: true })
  }),
]
