import type { Place, SunTimes } from '../types'

export const DEFAULT_PLACE: Place = {
  id: '3448439',
  name: 'São Paulo',
  region: 'São Paulo',
  country: 'Brasil',
  countryCode: 'BR',
  latitude: -23.5475,
  longitude: -46.63611,
  timezone: 'America/Sao_Paulo',
}

export const SUGGESTED_PLACES: Place[] = [
  DEFAULT_PLACE,
  { id: '3451190', name: 'Rio de Janeiro', region: 'Rio de Janeiro', country: 'Brasil', countryCode: 'BR', latitude: -22.90642, longitude: -43.18223, timezone: 'America/Sao_Paulo' },
  { id: '3390760', name: 'Recife', region: 'Pernambuco', country: 'Brasil', countryCode: 'BR', latitude: -8.05389, longitude: -34.88111, timezone: 'America/Recife' },
  { id: '3663517', name: 'Manaus', region: 'Amazonas', country: 'Brasil', countryCode: 'BR', latitude: -3.10194, longitude: -60.025, timezone: 'America/Manaus' },
  { id: '2267057', name: 'Lisboa', region: 'Lisboa', country: 'Portugal', countryCode: 'PT', latitude: 38.71667, longitude: -9.13333, timezone: 'Europe/Lisbon' },
  { id: '1850147', name: 'Tóquio', region: 'Tóquio', country: 'Japão', countryCode: 'JP', latitude: 35.6895, longitude: 139.69171, timezone: 'Asia/Tokyo' },
]

/** Data de hoje (YYYY-MM-DD) no fuso informado. */
export function todayInZone(timezone: string, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  } catch {
    return now.toISOString().slice(0, 10)
  }
}

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "2026-12-26" -> "sábado, 26 de dezembro de 2026" */
export function formatDateLong(date: string): string {
  if (!isValidDate(date)) return date
  const [y, m, d] = date.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${weekday}, ${d} de ${MONTHS[m - 1]} de ${y}`
}

export function formatDateShort(date: string): string {
  if (!isValidDate(date)) return date
  const [y, m, d] = date.split('-').map(Number)
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
}

/** Extrai HH:MM de um ISO com fuso ("2026-06-21T06:47:50-03:00"). */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const match = /T(\d{2}):(\d{2})/.exec(iso)
  return match ? `${match[1]}:${match[2]}` : '—'
}

/** Minutos desde a meia-noite local do ISO. */
export function minutesOfDay(iso: string): number | null {
  const match = /T(\d{2}):(\d{2})/.exec(iso)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

const pad = (n: number) => String(n).padStart(2, '0')

export function minutesToClock(total: number): string {
  const t = ((Math.round(total) % 1440) + 1440) % 1440
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`
}

/** Segundos -> "13 h 35 min" */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—'
  const totalMinutes = Math.round(seconds / 60)
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${h} h ${pad(m)} min`
}

export interface GoldenHour {
  morningStart: string
  morningEnd: string
  eveningStart: string
  eveningEnd: string
}

/**
 * Hora dourada aproximada: da primeira luz do nascer até ~1 h depois,
 * e de ~1 h antes do pôr até o pôr do sol.
 */
export function goldenHour(times: Pick<SunTimes, 'sunrise' | 'sunset'>): GoldenHour | null {
  const rise = minutesOfDay(times.sunrise)
  const set = minutesOfDay(times.sunset)
  if (rise === null || set === null) return null
  return {
    morningStart: minutesToClock(rise),
    morningEnd: minutesToClock(rise + 60),
    eveningStart: minutesToClock(set - 60),
    eveningEnd: minutesToClock(set),
  }
}

export type SunPhase = 'night' | 'twilight-morning' | 'day' | 'twilight-evening'

/** Fase do dia para um horário local (minutos), útil quando a data é hoje. */
export function sunPhase(times: SunTimes, nowMinutes: number): SunPhase {
  const dawn = minutesOfDay(times.civilTwilightBegin)
  const rise = minutesOfDay(times.sunrise)
  const set = minutesOfDay(times.sunset)
  const dusk = minutesOfDay(times.civilTwilightEnd)
  if (dawn === null || rise === null || set === null || dusk === null) {
    // Sol da meia-noite ou noite polar: usa a duração do dia.
    return times.dayLength >= 86400 ? 'day' : 'night'
  }
  if (nowMinutes < dawn || nowMinutes >= dusk) return 'night'
  if (nowMinutes < rise) return 'twilight-morning'
  if (nowMinutes < set) return 'day'
  return 'twilight-evening'
}

export const PHASE_LABELS: Record<SunPhase, string> = {
  night: 'Noite 🌙',
  'twilight-morning': 'Amanhecendo 🌅',
  day: 'Dia ☀️',
  'twilight-evening': 'Anoitecendo 🌇',
}

/** Progresso do sol entre nascer e pôr (0 a 1). */
export function dayProgress(times: Pick<SunTimes, 'sunrise' | 'sunset'>, nowMinutes: number): number {
  const rise = minutesOfDay(times.sunrise)
  const set = minutesOfDay(times.sunset)
  if (rise === null || set === null || set <= rise) return 0
  return Math.max(0, Math.min(1, (nowMinutes - rise) / (set - rise)))
}

/** Minutos atuais no fuso informado. */
export function nowMinutesInZone(timezone: string, now: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now)
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0)
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
    return h * 60 + m
  } catch {
    return now.getHours() * 60 + now.getMinutes()
  }
}

export function formatElevation(elevation: number | null): string {
  if (elevation === null || !Number.isFinite(elevation)) return 'Indisponível'
  return `${Math.round(elevation).toLocaleString('pt-BR')} m`
}

export function formatCoords(lat: number, lng: number): string {
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lng >= 0 ? 'L' : 'O'
  return `${Math.abs(lat).toFixed(2)}° ${ns}, ${Math.abs(lng).toFixed(2)}° ${ew}`
}

export function placeSubtitle(place: Pick<Place, 'region' | 'country'>): string {
  return [place.region, place.country].filter(Boolean).join(', ')
}

export function samePlace(a: Pick<Place, 'latitude' | 'longitude'>, b: Pick<Place, 'latitude' | 'longitude'>): boolean {
  return Math.abs(a.latitude - b.latitude) < 0.0001 && Math.abs(a.longitude - b.longitude) < 0.0001
}

/** Diferença entre a duração do dia de hoje e a de ontem, em minutos (arredondada). */
export function dayLengthDelta(today: number, yesterday: number): number {
  return Math.round((today - yesterday) / 60)
}
