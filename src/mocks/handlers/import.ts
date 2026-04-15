import { http, HttpResponse } from 'msw'
import importData from '../data/import.json'

export const importHandlers = [
  http.get('/api/import', () => {
    return HttpResponse.json({
      success: true,
      data: importData,
    })
  }),
]
