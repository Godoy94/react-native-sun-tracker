import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'
import SunScreen from '../app/index'
import PlacesScreen from '../app/places'
import { usePlacesStore } from '../store/placesStore'
import { DEFAULT_PLACE, SUGGESTED_PLACES } from '../utils/solar'

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

const routes = { index: SunScreen, places: PlacesScreen }

const sunResults = (date: string, length = 48902) => ({
  sunrise: `${date}T05:19:36-03:00`,
  sunset: `${date}T18:54:38-03:00`,
  solar_noon: `${date}T12:07:07-03:00`,
  day_length: length,
  civil_twilight_begin: `${date}T04:54:20-03:00`,
  civil_twilight_end: `${date}T19:19:55-03:00`,
  nautical_twilight_begin: `${date}T04:23:57-03:00`,
  nautical_twilight_end: `${date}T19:50:18-03:00`,
  astronomical_twilight_begin: `${date}T03:52:12-03:00`,
  astronomical_twilight_end: `${date}T20:22:03-03:00`,
})

const recifeGeo = { id: 3390760, name: 'Recife', latitude: -8.05389, longitude: -34.88111, country: 'Brasil', country_code: 'BR', admin1: 'Pernambuco', timezone: 'America/Recife' }

type Custom = { body: unknown; ok?: boolean; status?: number } | undefined

const routeFetch = (handler?: (url: string) => Custom) => {
  const fn = jest.fn(async (url: string) => {
    const custom = handler?.(url)
    if (custom) return { ok: custom.ok ?? true, status: custom.status ?? 200, json: async () => custom.body }
    const u = new URL(url)
    if (url.includes('sunrise-sunset')) {
      const date = u.searchParams.get('date') ?? '2026-12-26'
      return { ok: true, status: 200, json: async () => ({ results: sunResults(date), status: 'OK' }) }
    }
    if (url.includes('elevation')) return { ok: true, status: 200, json: async () => ({ elevation: [737] }) }
    if (url.includes('geocoding')) {
      const name = u.searchParams.get('name') ?? ''
      return { ok: true, status: 200, json: async () => (name.toLowerCase().startsWith('rec') ? { results: [recifeGeo] } : {}) }
    }
    return { ok: false, status: 404, json: async () => ({}) }
  })
  globalThis.fetch = fn as unknown as typeof fetch
  return fn
}

beforeEach(() => {
  usePlacesStore.setState({ saved: [], lastPlace: DEFAULT_PLACE })
  routeFetch()
})

describe('tela de horários solares', () => {
  it('mostra São Paulo com nascer, pôr do sol e duração do dia', async () => {
    await renderRouter(routes, { initialUrl: '/' })
    expect((await screen.findAllByText('São Paulo')).length).toBeGreaterThan(0)
    expect(await screen.findByText('🌅 05:19')).toBeTruthy()
    expect(screen.getByText('18:54 🌇')).toBeTruthy()
    expect(screen.getAllByText('13 h 35 min').length).toBeGreaterThan(0)
    expect(screen.getByLabelText('Meio-dia solar: 12:07')).toBeTruthy()
  })

  it('mostra altitude, hora dourada e crepúsculos', async () => {
    await renderRouter(routes, { initialUrl: '/' })
    await screen.findByText('🌅 05:19')
    expect(await screen.findByLabelText('Altitude: 737 m')).toBeTruthy()
    expect(screen.getByLabelText('Manhã: 05:19 – 06:19')).toBeTruthy()
    expect(screen.getByLabelText('Tarde: 17:54 – 18:54')).toBeTruthy()
    expect(screen.getByLabelText('Crepúsculo civil: manhã 04:54, noite 19:19')).toBeTruthy()
    expect(screen.getByLabelText('Crepúsculo astronômico: manhã 03:52, noite 20:22')).toBeTruthy()
  })

  it('navega entre os dias', async () => {
    const fn = routeFetch()
    await renderRouter(routes, { initialUrl: '/' })
    await screen.findByText('🌅 05:19')
    await fireEvent.press(screen.getByLabelText('Próximo dia'))
    expect(await screen.findByText('Voltar para hoje')).toBeTruthy()
    const dates = fn.mock.calls.map(([u]) => new URL(String(u)).searchParams.get('date')).filter(Boolean)
    expect(new Set(dates).size).toBeGreaterThan(1)
    await fireEvent.press(screen.getByText('Voltar para hoje'))
    await waitFor(() => expect(screen.queryByText('Voltar para hoje')).toBeNull())
  })

  it('troca de cidade pelas sugestões', async () => {
    const fn = routeFetch()
    await renderRouter(routes, { initialUrl: '/' })
    await screen.findByText('🌅 05:19')
    await fireEvent.press(screen.getByLabelText('Lisboa'))
    await waitFor(() => expect(screen.getAllByText('Lisboa').length).toBeGreaterThan(1))
    expect(fn.mock.calls.some(([u]) => String(u).includes('tzid=Europe%2FLisbon'))).toBe(true)
  })

  it('busca uma cidade e mostra os resultados', async () => {
    await renderRouter(routes, { initialUrl: '/' })
    await screen.findByText('🌅 05:19')
    await fireEvent.changeText(screen.getByLabelText('Buscar cidade (ex.: Recife, Lisboa)…'), 'rec')
    await fireEvent.press(await screen.findByLabelText('Ver horários de Recife'))
    expect(await screen.findByText('Pernambuco, Brasil')).toBeTruthy()
  })

  it('mostra busca sem resultados', async () => {
    await renderRouter(routes, { initialUrl: '/' })
    await screen.findByText('🌅 05:19')
    await fireEvent.changeText(screen.getByLabelText('Buscar cidade (ex.: Recife, Lisboa)…'), 'zzzz')
    expect(await screen.findByText('Nenhuma cidade encontrada para “zzzz”.')).toBeTruthy()
  })

  it('salva e remove o local atual', async () => {
    await renderRouter(routes, { initialUrl: '/' })
    await fireEvent.press(await screen.findByLabelText('Salvar São Paulo'))
    expect(usePlacesStore.getState().saved.map((p) => p.name)).toEqual(['São Paulo'])
    await fireEvent.press(screen.getByLabelText('Remover São Paulo dos locais salvos'))
    expect(usePlacesStore.getState().saved).toEqual([])
  })

  it('mostra erro e permite tentar novamente', async () => {
    let fail = true
    routeFetch((url) => (fail && url.includes('sunrise-sunset') ? { body: {}, ok: false, status: 503 } : undefined))
    await renderRouter(routes, { initialUrl: '/' })
    expect(await screen.findByText(/respondeu com erro \(503\)/)).toBeTruthy()
    fail = false
    await fireEvent.press(screen.getByText('Tentar novamente'))
    expect(await screen.findByText('🌅 05:19')).toBeTruthy()
  })

  it('explica data inválida retornada pela API', async () => {
    routeFetch((url) => (url.includes('sunrise-sunset') ? { body: { results: '', status: 'INVALID_DATE' } } : undefined))
    await renderRouter(routes, { initialUrl: '/' })
    expect(await screen.findByText('Data inválida. Escolha outra data.')).toBeTruthy()
  })

  it('abre o local recebido da lista de salvos', async () => {
    const recife = SUGGESTED_PLACES[2]
    await renderRouter(routes, { initialUrl: `/?place=${encodeURIComponent(JSON.stringify(recife))}` })
    expect((await screen.findAllByText('Recife')).length).toBeGreaterThan(0)
    expect(screen.getByText('Pernambuco, Brasil')).toBeTruthy()
  })
})

describe('locais salvos', () => {
  it('mostra estado vazio', async () => {
    await renderRouter(routes, { initialUrl: '/places' })
    expect(await screen.findByText('Nenhum local salvo')).toBeTruthy()
  })

  it('lista locais, remove e abre os horários', async () => {
    usePlacesStore.setState({ saved: [SUGGESTED_PLACES[2], SUGGESTED_PLACES[4]] })
    await renderRouter(routes, { initialUrl: '/places' })
    expect(await screen.findByText('2 locais salvos no aparelho. Toque para ver os horários.')).toBeTruthy()
    await fireEvent.press(screen.getByLabelText('Remover Lisboa dos locais salvos'))
    await waitFor(() => expect(screen.queryByText('Lisboa')).toBeNull())
    await fireEvent.press(screen.getByLabelText('Ver horários de Recife'))
    expect(await screen.findByText('Pernambuco, Brasil')).toBeTruthy()
    expect(usePlacesStore.getState().lastPlace.name).toBe('Recife')
  })

  it('limpa todos com confirmação', async () => {
    usePlacesStore.setState({ saved: [SUGGESTED_PLACES[2]] })
    await renderRouter(routes, { initialUrl: '/places' })
    await fireEvent.press(await screen.findByText('Limpar locais salvos'))
    await fireEvent.press(screen.getByText('Sim, limpar'))
    expect(await screen.findByText('Nenhum local salvo')).toBeTruthy()
  })
})
