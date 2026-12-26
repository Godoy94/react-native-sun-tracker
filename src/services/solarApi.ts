import type { Place, SunTimes } from '../types'
import { ApiError, getJson } from './http'

export const SUN_API_URL = 'https://api.sunrise-sunset.org/json'
export const ELEVATION_API_URL = 'https://api.open-meteo.com/v1/elevation'
export const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search'

interface RawSun {
  results?: Record<string, string | number> | string
  status?: string
  tzid?: string
}

interface RawGeo {
  id: number
  name: string
  latitude: number
  longitude: number
  country?: string
  country_code?: string
  admin1?: string
  timezone?: string
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')

export function mapSunTimes(raw: Record<string, string | number>): SunTimes {
  return {
    sunrise: str(raw.sunrise),
    sunset: str(raw.sunset),
    solarNoon: str(raw.solar_noon),
    dayLength: typeof raw.day_length === 'number' ? raw.day_length : Number(raw.day_length) || 0,
    civilTwilightBegin: str(raw.civil_twilight_begin),
    civilTwilightEnd: str(raw.civil_twilight_end),
    nauticalTwilightBegin: str(raw.nautical_twilight_begin),
    nauticalTwilightEnd: str(raw.nautical_twilight_end),
    astronomicalTwilightBegin: str(raw.astronomical_twilight_begin),
    astronomicalTwilightEnd: str(raw.astronomical_twilight_end),
  }
}

export function buildSunUrl(place: Pick<Place, 'latitude' | 'longitude' | 'timezone'>, date: string): string {
  const params = new URLSearchParams({
    lat: String(place.latitude),
    lng: String(place.longitude),
    date,
    formatted: '0',
  })
  if (place.timezone) params.set('tzid', place.timezone)
  return `${SUN_API_URL}?${params.toString()}`
}

const STATUS_ERRORS: Record<string, string> = {
  INVALID_REQUEST: 'A Sunrise-Sunset API recusou os parâmetros enviados.',
  INVALID_DATE: 'Data inválida. Escolha outra data.',
  INVALID_TZID: 'Fuso horário inválido para este local.',
  UNKNOWN_ERROR: 'A Sunrise-Sunset API encontrou um erro. Tente novamente.',
}

export async function fetchSunTimes(place: Pick<Place, 'latitude' | 'longitude' | 'timezone'>, date: string): Promise<SunTimes> {
  const data = await getJson<RawSun>(buildSunUrl(place, date), 'Sunrise-Sunset API')
  if (!data || data.status !== 'OK' || !data.results || typeof data.results === 'string') {
    throw new ApiError(STATUS_ERRORS[data?.status ?? ''] ?? 'Não foi possível obter os horários solares.')
  }
  return mapSunTimes(data.results)
}

export async function fetchElevation(place: Pick<Place, 'latitude' | 'longitude'>): Promise<number | null> {
  const params = new URLSearchParams({ latitude: String(place.latitude), longitude: String(place.longitude) })
  const data = await getJson<{ elevation?: number[] }>(`${ELEVATION_API_URL}?${params.toString()}`, 'Open-Meteo Elevation API')
  const value = data?.elevation?.[0]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function mapPlace(raw: RawGeo): Place {
  return {
    id: String(raw.id),
    name: raw.name,
    region: raw.admin1 ?? '',
    country: raw.country ?? '',
    countryCode: raw.country_code ?? '',
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone ?? '',
  }
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const params = new URLSearchParams({ name: q, count: '8', language: 'pt', format: 'json' })
  const data = await getJson<{ results?: RawGeo[] }>(`${GEOCODING_API_URL}?${params.toString()}`, 'Open-Meteo Geocoding API')
  return (data?.results ?? []).filter((r) => r && typeof r.latitude === 'number').map(mapPlace)
}
