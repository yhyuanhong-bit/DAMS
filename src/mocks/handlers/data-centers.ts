import { http, HttpResponse } from 'msw'
import dataCentersData from '../data/data-centers.json'

export const dataCenterHandlers = [
  http.get('/api/data-centers', () => {
    return HttpResponse.json({
      success: true,
      data: dataCentersData,
    })
  }),
]
