import {
  addDays,
  dayLengthDelta,
  dayProgress,
  formatCoords,
  formatDateLong,
  formatDateShort,
  formatDuration,
  formatElevation,
  formatTime,
  goldenHour,
  isValidDate,
  minutesOfDay,
  minutesToClock,
  nowMinutesInZone,
  placeSubtitle,
  samePlace,
  sunPhase,
  todayInZone,
} from './solar'
import type { SunTimes } from '../types'

const times: SunTimes = {
  sunrise: '2026-06-21T06:47:50-03:00',
  sunset: '2026-06-21T17:28:54-03:00',
  solarNoon: '2026-06-21T12:08:22-03:00',
  dayLength: 38464,
  civilTwilightBegin: '2026-06-21T06:23:12-03:00',
  civilTwilightEnd: '2026-06-21T17:53:32-03:00',
  nauticalTwilightBegin: '2026-06-21T05:55:00-03:00',
  nauticalTwilightEnd: '2026-06-21T18:21:44-03:00',
  astronomicalTwilightBegin: '2026-06-21T05:27:15-03:00',
  astronomicalTwilightEnd: '2026-06-21T18:49:29-03:00',
}

describe('datas', () => {
  it('soma e subtrai dias atravessando meses e anos', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })

  it('valida datas', () => {
    expect(isValidDate('2026-12-26')).toBe(true)
    expect(isValidDate('2026-02-30')).toBe(false)
    expect(isValidDate('26/12/2026')).toBe(false)
  })

  it('formata datas em pt-BR', () => {
    expect(formatDateLong('2026-12-26')).toBe('sábado, 26 de dezembro de 2026')
    expect(formatDateShort('2026-12-26')).toBe('26/12/2026')
  })

  it('calcula hoje no fuso do local', () => {
    const now = new Date('2026-12-27T01:30:00Z')
    expect(todayInZone('America/Sao_Paulo', now)).toBe('2026-12-26')
    expect(todayInZone('Asia/Tokyo', now)).toBe('2026-12-27')
  })

  it('calcula os minutos atuais no fuso', () => {
    const now = new Date('2026-12-26T15:10:00Z')
    expect(nowMinutesInZone('America/Sao_Paulo', now)).toBe(12 * 60 + 10)
    expect(nowMinutesInZone('UTC', now)).toBe(15 * 60 + 10)
  })
})

describe('horários', () => {
  it('extrai HH:MM do ISO com fuso', () => {
    expect(formatTime(times.sunrise)).toBe('06:47')
    expect(formatTime('')).toBe('—')
    expect(formatTime(null)).toBe('—')
    expect(minutesOfDay(times.sunset)).toBe(17 * 60 + 28)
  })

  it('converte minutos em relógio', () => {
    expect(minutesToClock(0)).toBe('00:00')
    expect(minutesToClock(-30)).toBe('23:30')
    expect(minutesToClock(1500)).toBe('01:00')
  })

  it('formata duração do dia', () => {
    expect(formatDuration(38464)).toBe('10 h 41 min')
    expect(formatDuration(48902)).toBe('13 h 35 min')
    expect(formatDuration(-1)).toBe('—')
  })

  it('calcula a hora dourada aproximada', () => {
    expect(goldenHour(times)).toEqual({ morningStart: '06:47', morningEnd: '07:47', eveningStart: '16:28', eveningEnd: '17:28' })
    expect(goldenHour({ sunrise: '', sunset: '' })).toBeNull()
  })
})

describe('fase do dia', () => {
  it('identifica noite, crepúsculo e dia', () => {
    expect(sunPhase(times, 3 * 60)).toBe('night')
    expect(sunPhase(times, 6 * 60 + 30)).toBe('twilight-morning')
    expect(sunPhase(times, 12 * 60)).toBe('day')
    expect(sunPhase(times, 17 * 60 + 40)).toBe('twilight-evening')
    expect(sunPhase(times, 20 * 60)).toBe('night')
  })

  it('trata sol da meia-noite e noite polar', () => {
    expect(sunPhase({ ...times, sunrise: '', dayLength: 86400 }, 0)).toBe('day')
    expect(sunPhase({ ...times, sunrise: '', dayLength: 0 }, 0)).toBe('night')
  })

  it('calcula o progresso do dia', () => {
    expect(dayProgress(times, 3 * 60)).toBe(0)
    expect(dayProgress(times, 23 * 60)).toBe(1)
    const mid = dayProgress(times, 12 * 60 + 8)
    expect(mid).toBeGreaterThan(0.45)
    expect(mid).toBeLessThan(0.55)
  })

  it('compara a duração do dia com ontem', () => {
    expect(dayLengthDelta(38464, 38400)).toBe(1)
    expect(dayLengthDelta(38400, 38520)).toBe(-2)
  })
})

describe('locais', () => {
  it('formata altitude e coordenadas', () => {
    expect(formatElevation(737)).toBe('737 m')
    expect(formatElevation(1234.6)).toBe('1.235 m')
    expect(formatElevation(null)).toBe('Indisponível')
    expect(formatCoords(-23.5475, -46.63611)).toBe('23.55° S, 46.64° O')
    expect(formatCoords(38.7, 9.1)).toBe('38.70° N, 9.10° L')
  })

  it('monta subtítulo e compara locais', () => {
    expect(placeSubtitle({ region: 'Pernambuco', country: 'Brasil' })).toBe('Pernambuco, Brasil')
    expect(placeSubtitle({ region: '', country: 'Brasil' })).toBe('Brasil')
    expect(samePlace({ latitude: 1, longitude: 2 }, { latitude: 1.00001, longitude: 2 })).toBe(true)
    expect(samePlace({ latitude: 1, longitude: 2 }, { latitude: 1.1, longitude: 2 })).toBe(false)
  })
})
