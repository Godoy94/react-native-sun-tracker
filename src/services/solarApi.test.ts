import { buildSunUrl, fetchElevation, fetchSunTimes, mapPlace, mapSunTimes, searchPlaces } from './solarApi'
import { ApiError } from './http'

const sp = { latitude: -23.55, longitude: -46.63, timezone: 'America/Sao_Paulo' }

const results = {
  sunrise: '2026-06-21T06:47:50-03:00',
  sunset: '2026-06-21T17:28:54-03:00',
  solar_noon: '2026-06-21T12:08:22-03:00',
  day_length: 38464,
  civil_twilight_begin: '2026-06-21T06:23:12-03:00',
  civil_twilight_end: '2026-06-21T17:53:32-03:00',
  nautical_twilight_begin: '2026-06-21T05:55:00-03:00',
  nautical_twilight_end: '2026-06-21T18:21:44-03:00',
  astronomical_twilight_begin: '2026-06-21T05:27:15-03:00',
  astronomical_twilight_end: '2026-06-21T18:49:29-03:00',
}

const mockFetch = (body: unknown, init: { ok?: boolean; status?: number } = {}) => {
  const fn = jest.fn().mockResolvedValue({ ok: init.ok ?? true, status: init.status ?? 200, json: async () => body })
  globalThis.fetch = fn as unknown as typeof fetch
  return fn
}

describe('buildSunUrl', () => {
  it('inclui coordenadas, data, formato ISO e fuso', () => {
    expect(buildSunUrl(sp, '2026-06-21')).toBe(
      'https://api.sunrise-sunset.org/json?lat=-23.55&lng=-46.63&date=2026-06-21&formatted=0&tzid=America%2FSao_Paulo',
    )
  })

  it('omite o fuso quando desconhecido', () => {
    expect(buildSunUrl({ ...sp, timezone: '' }, '2026-06-21')).not.toContain('tzid')
  })
})

describe('fetchSunTimes', () => {
  it('mapeia os horários', async () => {
    mockFetch({ results, status: 'OK', tzid: 'America/Sao_Paulo' })
    const t = await fetchSunTimes(sp, '2026-06-21')
    expect(t.sunrise).toBe(results.sunrise)
    expect(t.solarNoon).toBe(results.solar_noon)
    expect(t.dayLength).toBe(38464)
    expect(t.astronomicalTwilightEnd).toBe(results.astronomical_twilight_end)
  })

  it('converte duração em texto e campos ausentes', () => {
    const t = mapSunTimes({ day_length: '3600' })
    expect(t.dayLength).toBe(3600)
    expect(t.sunrise).toBe('')
  })

  it('explica status de erro da API', async () => {
    mockFetch({ results: '', status: 'INVALID_DATE' })
    await expect(fetchSunTimes(sp, '2026-02-30')).rejects.toThrow('Data inválida. Escolha outra data.')
    mockFetch({ results: '', status: 'INVALID_TZID' })
    await expect(fetchSunTimes(sp, '2026-06-21')).rejects.toThrow(/Fuso horário inválido/)
  })

  it('trata erro HTTP e rede', async () => {
    mockFetch({}, { ok: false, status: 500 })
    await expect(fetchSunTimes(sp, '2026-06-21')).rejects.toThrow(/erro \(500\)/)
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('fail')) as unknown as typeof fetch
    await expect(fetchSunTimes(sp, '2026-06-21')).rejects.toThrow(ApiError)
  })
})

describe('fetchElevation', () => {
  it('retorna a altitude', async () => {
    const fn = mockFetch({ elevation: [737] })
    expect(await fetchElevation(sp)).toBe(737)
    expect(fn).toHaveBeenCalledWith('https://api.open-meteo.com/v1/elevation?latitude=-23.55&longitude=-46.63')
  })

  it('retorna null quando não há valor', async () => {
    mockFetch({ elevation: [] })
    expect(await fetchElevation(sp)).toBeNull()
  })
})

describe('searchPlaces', () => {
  it('não busca com menos de 2 letras', async () => {
    const fn = mockFetch({})
    expect(await searchPlaces(' a ')).toEqual([])
    expect(fn).not.toHaveBeenCalled()
  })

  it('busca cidades em português e mapeia', async () => {
    const fn = mockFetch({
      results: [{ id: 3390760, name: 'Recife', latitude: -8.05, longitude: -34.88, country: 'Brasil', country_code: 'BR', admin1: 'Pernambuco', timezone: 'America/Recife' }],
    })
    const places = await searchPlaces('Recife')
    expect(fn.mock.calls[0][0]).toContain('language=pt')
    expect(places).toEqual([
      { id: '3390760', name: 'Recife', region: 'Pernambuco', country: 'Brasil', countryCode: 'BR', latitude: -8.05, longitude: -34.88, timezone: 'America/Recife' },
    ])
  })

  it('retorna vazio quando não há resultados', async () => {
    mockFetch({ generationtime_ms: 1 })
    expect(await searchPlaces('zzzzqqq')).toEqual([])
  })

  it('preenche campos opcionais', () => {
    expect(mapPlace({ id: 1, name: 'X', latitude: 0, longitude: 0 })).toMatchObject({ region: '', country: '', timezone: '' })
  })
})
