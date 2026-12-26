export const colors = {
  background: '#0b1b33',
  surface: '#12264a',
  surfaceAlt: '#1a3260',
  border: '#27457c',
  text: '#f5f8ff',
  textMuted: '#9fb3d9',
  primary: '#f59e0b',
  primarySoft: '#4a3410',
  onPrimary: '#1f1302',
  accent: '#fcd34d',
  success: '#4ade80',
  successSoft: '#12361f',
  danger: '#fb7185',
  dangerSoft: '#451a2b',
  headerBackground: '#0e2140',
  sunrise: '#fb923c',
  sunset: '#f472b6',
  night: '#818cf8',
} as const

export type Palette = typeof colors
