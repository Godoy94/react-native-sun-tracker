import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Place } from '../types'
import { DEFAULT_PLACE, SUGGESTED_PLACES } from '../utils/solar'
import { isSaved, STORAGE_KEY, usePlacesStore } from './placesStore'

const recife = SUGGESTED_PLACES[2]
const lisboa = SUGGESTED_PLACES[4]

beforeEach(async () => {
  usePlacesStore.setState({ saved: [], lastPlace: DEFAULT_PLACE })
  await AsyncStorage.clear()
})

describe('placesStore', () => {
  it('começa com São Paulo como último local', () => {
    expect(usePlacesStore.getState().lastPlace.name).toBe('São Paulo')
  })

  it('salva e remove locais', () => {
    expect(usePlacesStore.getState().toggleSaved(recife)).toBe(true)
    expect(isSaved(usePlacesStore.getState().saved, recife)).toBe(true)
    expect(usePlacesStore.getState().toggleSaved({ ...recife, id: 'outro' } as Place)).toBe(false)
    expect(usePlacesStore.getState().saved).toEqual([])
  })

  it('mantém o mais recente primeiro e remove por id', () => {
    usePlacesStore.getState().toggleSaved(recife)
    usePlacesStore.getState().toggleSaved(lisboa)
    expect(usePlacesStore.getState().saved[0].name).toBe('Lisboa')
    usePlacesStore.getState().removeSaved(lisboa.id)
    expect(usePlacesStore.getState().saved.map((p) => p.name)).toEqual(['Recife'])
  })

  it('guarda o último local, limpa e persiste', async () => {
    usePlacesStore.getState().setLastPlace(lisboa)
    usePlacesStore.getState().toggleSaved(recife)
    expect(usePlacesStore.getState().lastPlace.name).toBe('Lisboa')
    await new Promise((r) => setTimeout(r, 0))
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    expect(raw).toContain('Recife')
    expect(raw).toContain('Lisboa')
    usePlacesStore.getState().clearSaved()
    expect(usePlacesStore.getState().saved).toEqual([])
  })
})
