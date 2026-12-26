export interface Place {
  id: string
  name: string
  region: string
  country: string
  countryCode: string
  latitude: number
  longitude: number
  timezone: string
}

export interface SunTimes {
  sunrise: string
  sunset: string
  solarNoon: string
  dayLength: number
  civilTwilightBegin: string
  civilTwilightEnd: string
  nauticalTwilightBegin: string
  nauticalTwilightEnd: string
  astronomicalTwilightBegin: string
  astronomicalTwilightEnd: string
}

export interface SolarReport {
  place: Place
  date: string
  times: SunTimes
  elevation: number | null
}
