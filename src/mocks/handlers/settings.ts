import { http, HttpResponse } from 'msw'
import settingsData from '../data/settings.json'

export const settingsHandlers = [
  http.get('/api/settings', () => {
    return HttpResponse.json({
      success: true,
      data: settingsData,
    })
  }),
]
