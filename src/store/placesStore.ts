import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Place } from '../types'
import { DEFAULT_PLACE, samePlace } from '../utils/solar'

export const STORAGE_KEY = 'sun-tracker:places:v1'
export const MAX_SAVED = 20

interface State {
  saved: Place[]
  lastPlace: Place
}

interface Actions {
  /** Salva ou remove um local. Retorna true se passou a estar salvo. */
  toggleSaved: (place: Place) => boolean
  removeSaved: (id: string) => void
  clearSaved: () => void
  setLastPlace: (place: Place) => void
}

export type PlacesStore = State & Actions

export const usePlacesStore = create<PlacesStore>()(
  persist(
    (set, get) => ({
      saved: [],
      lastPlace: DEFAULT_PLACE,

      toggleSaved: (place) => {
        const { saved } = get()
        if (saved.some((p) => samePlace(p, place))) {
          set({ saved: saved.filter((p) => !samePlace(p, place)) })
          return false
        }
        set({ saved: [place, ...saved].slice(0, MAX_SAVED) })
        return true
      },

      removeSaved: (id) => set((s) => ({ saved: s.saved.filter((p) => p.id !== id) })),

      clearSaved: () => set({ saved: [] }),

      setLastPlace: (place) => set({ lastPlace: place }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
)

export const isSaved = (saved: Place[], place: Pick<Place, 'latitude' | 'longitude'>) => saved.some((p) => samePlace(p, place))
