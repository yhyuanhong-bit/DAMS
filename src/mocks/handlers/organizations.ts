import { http, HttpResponse } from 'msw'
import organizationsData from '../data/organizations.json'

export const organizationHandlers = [
  http.get('/api/organizations', () => {
    return HttpResponse.json({
      success: true,
      data: organizationsData,
    })
  }),
]
