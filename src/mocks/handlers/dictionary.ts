import { http, HttpResponse } from 'msw'
import dictionaryData from '../data/dictionary.json'

export const dictionaryHandlers = [
  http.get('/api/dictionary', () => {
    return HttpResponse.json({
      success: true,
      data: dictionaryData,
    })
  }),
]
