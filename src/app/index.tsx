import { useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { NavTabs } from '../components/NavTabs'
import { SearchBar } from '../components/SearchBar'
import { Badge, Button, Card, Chip, ErrorState, LoadingState, MessageState, ProgressBar } from '../components/ui'
import { useAsync } from '../hooks/useAsync'
import { useHydrated } from '../hooks/useHydrated'
import { fetchElevation, fetchSunTimes, searchPlaces } from '../services/solarApi'
import { isSaved, usePlacesStore } from '../store/placesStore'
import { colors } from '../theme/colors'
import type { Place } from '../types'
import {
  addDays,
  dayProgress,
  formatCoords,
  formatDateLong,
  formatDuration,
  formatElevation,
  formatTime,
  goldenHour,
  nowMinutesInZone,
  PHASE_LABELS,
  placeSubtitle,
  SUGGESTED_PLACES,
  sunPhase,
  todayInZone,
} from '../utils/solar'

function TimeTile({ emoji, label, value, color }: { emoji: string; label: string; value: string; color?: string }) {
  return (
    <View style={styles.tile} accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.tileEmoji}>{emoji}</Text>
      <Text style={[styles.tileValue, color ? { color } : null]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row} accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  )
}

export default function SunScreen() {
  const params = useLocalSearchParams<{ place?: string }>()
  const hydrated = useHydrated(usePlacesStore)
  const saved = usePlacesStore((s) => s.saved)
  const lastPlace = usePlacesStore((s) => s.lastPlace)
  const toggleSaved = usePlacesStore((s) => s.toggleSaved)
  const setLastPlace = usePlacesStore((s) => s.setLastPlace)

  const paramKey = typeof params.place === 'string' ? params.place : ''
  const paramPlace = useMemo<Place | null>(() => {
    if (!paramKey) return null
    try {
      const parsed = JSON.parse(paramKey) as Place
      return parsed && typeof parsed.latitude === 'number' ? parsed : null
    } catch {
      return null
    }
  }, [paramKey])

  // Local escolhido nesta tela (busca ou sugestões); tem prioridade sobre o parâmetro e o último local.
  const [chosen, setChosen] = useState<{ key: string; place: Place } | null>(null)
  const [dateChoice, setDateChoice] = useState<{ key: string; date: string } | null>(null)

  const place: Place | null = chosen?.key === paramKey ? chosen.place : (paramPlace ?? (hydrated ? lastPlace : null))
  const placeKey = place ? `${paramKey}|${place.latitude},${place.longitude}` : ''
  const date: string | null = place ? (dateChoice?.key === placeKey ? dateChoice.date : todayInZone(place.timezone)) : null
  const setDate = (next: string) => setDateChoice({ key: placeKey, date: next })

  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setQuery(input.trim()), 400)
    return () => clearTimeout(timer)
  }, [input])

  const search = useAsync(() => searchPlaces(query), [query], query.length >= 2)

  const ready = !!place && !!date
  const sun = useAsync(() => fetchSunTimes(place as Place, date as string), [place?.latitude, place?.longitude, date], ready)
  const elevation = useAsync(() => fetchElevation(place as Place), [place?.latitude, place?.longitude], !!place)
  const yesterday = useAsync(
    () => fetchSunTimes(place as Place, addDays(date as string, -1)),
    [place?.latitude, place?.longitude, date],
    ready,
  )

  const choosePlace = (next: Place) => {
    setChosen({ key: paramKey, place: next })
    setLastPlace(next)
    setInput('')
    setQuery('')
  }

  const times = sun.data
  const isToday = !!place && !!date && date === todayInZone(place.timezone)
  const nowMinutes = place ? nowMinutesInZone(place.timezone) : 0
  const golden = useMemo(() => (times ? goldenHour(times) : null), [times])
  const savedNow = !!place && isSaved(saved, place)

  const delta =
    times && yesterday.data && !yesterday.error ? Math.round((times.dayLength - yesterday.data.dayLength) / 60) : null

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <NavTabs active="today" />

      <SearchBar value={input} onChangeText={setInput} placeholder="Buscar cidade (ex.: Recife, Lisboa)…" />
      {query.length >= 2 ? (
        <Card style={styles.results}>
          {search.loading ? (
            <Text style={styles.muted}>Buscando cidades…</Text>
          ) : search.error ? (
            <>
              <Text style={styles.errorText}>{search.error}</Text>
              <Button label="Tentar novamente" variant="secondary" onPress={search.reload} />
            </>
          ) : (search.data ?? []).length === 0 ? (
            <Text style={styles.muted}>Nenhuma cidade encontrada para “{query}”.</Text>
          ) : (
            (search.data ?? []).map((p) => (
              <Pressable
                key={p.id}
                onPress={() => choosePlace(p)}
                accessibilityRole="button"
                accessibilityLabel={`Ver horários de ${p.name}`}
                style={({ pressed }) => [styles.result, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.resultName}>{p.name}</Text>
                <Text style={styles.muted}>{placeSubtitle(p)}</Text>
              </Pressable>
            ))
          )}
        </Card>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {SUGGESTED_PLACES.map((p) => (
            <Chip key={p.id} label={p.name} selected={!!place && place.id === p.id} onPress={() => choosePlace(p)} />
          ))}
        </ScrollView>
      )}

      {!place || !date ? (
        <LoadingState label="Carregando locais salvos…" />
      ) : (
        <>
          <Card style={styles.placeCard}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.placeName}>{place.name}</Text>
              <Text style={styles.muted}>{placeSubtitle(place)}</Text>
              <Text style={styles.coords}>
                {formatCoords(place.latitude, place.longitude)} · ⛰️ {elevation.loading ? '…' : formatElevation(elevation.data)}
              </Text>
            </View>
            <Pressable
              onPress={() => toggleSaved(place)}
              accessibilityRole="button"
              accessibilityLabel={savedNow ? `Remover ${place.name} dos locais salvos` : `Salvar ${place.name}`}
              accessibilityState={{ selected: savedNow }}
              style={[styles.saveButton, savedNow && styles.saveButtonActive]}
            >
              <Text style={[styles.saveText, savedNow && { color: colors.onPrimary }]}>{savedNow ? '📍 Salvo' : '📍 Salvar'}</Text>
            </Pressable>
          </Card>

          <View style={styles.dateRow}>
            <Pressable onPress={() => setDate(addDays(date, -1))} accessibilityRole="button" accessibilityLabel="Dia anterior" style={styles.dateButton}>
              <Text style={styles.dateButtonText}>‹</Text>
            </Pressable>
            <View style={styles.dateCenter}>
              <Text style={styles.dateText}>{formatDateLong(date)}</Text>
              {!isToday ? (
                <Pressable onPress={() => setDate(todayInZone(place.timezone))} accessibilityRole="button" accessibilityLabel="Voltar para hoje">
                  <Text style={styles.todayLink}>Voltar para hoje</Text>
                </Pressable>
              ) : (
                <Text style={styles.muted}>Hoje · fuso {place.timezone || 'UTC'}</Text>
              )}
            </View>
            <Pressable onPress={() => setDate(addDays(date, 1))} accessibilityRole="button" accessibilityLabel="Próximo dia" style={styles.dateButton}>
              <Text style={styles.dateButtonText}>›</Text>
            </Pressable>
          </View>

          {sun.loading ? (
            <LoadingState label="Calculando horários solares…" />
          ) : sun.error ? (
            <ErrorState message={sun.error} onRetry={sun.reload} />
          ) : !times ? (
            <MessageState emoji="🌤️" title="Sem dados solares" hint="Tente novamente em instantes." actionLabel="Recarregar" onAction={sun.reload} />
          ) : (
            <>
              <Card style={styles.sunCard}>
                <View style={styles.sunHeader}>
                  <View>
                    <Text style={styles.sunLabel}>Nascer do sol</Text>
                    <Text style={[styles.sunBig, { color: colors.sunrise }]}>🌅 {formatTime(times.sunrise)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.sunLabel}>Pôr do sol</Text>
                    <Text style={[styles.sunBig, { color: colors.sunset }]}>{formatTime(times.sunset)} 🌇</Text>
                  </View>
                </View>
                <ProgressBar value={isToday ? dayProgress(times, nowMinutes) : 0} label="Progresso do dia" />
                <View style={styles.sunFooter}>
                  <Text style={styles.muted}>Duração do dia: {formatDuration(times.dayLength)}</Text>
                  {isToday ? <Badge label={PHASE_LABELS[sunPhase(times, nowMinutes)]} tone="accent" /> : null}
                </View>
                {delta !== null ? (
                  <Text style={styles.delta}>
                    {delta === 0
                      ? 'Mesma duração do dia de ontem.'
                      : `${Math.abs(delta)} min ${delta > 0 ? 'a mais' : 'a menos'} de luz que ontem ${delta > 0 ? '📈' : '📉'}`}
                  </Text>
                ) : null}
              </Card>

              <View style={styles.tiles}>
                <TimeTile emoji="🕛" label="Meio-dia solar" value={formatTime(times.solarNoon)} />
                <TimeTile emoji="⏱️" label="Duração do dia" value={formatDuration(times.dayLength)} />
                <TimeTile emoji="⛰️" label="Altitude" value={elevation.loading ? '…' : formatElevation(elevation.data)} />
              </View>

              <Card style={styles.section}>
                <Text style={styles.sectionTitle}>✨ Hora dourada (aproximada)</Text>
                {golden ? (
                  <>
                    <Row label="Manhã" value={`${golden.morningStart} – ${golden.morningEnd}`} />
                    <Row label="Tarde" value={`${golden.eveningStart} – ${golden.eveningEnd}`} />
                  </>
                ) : (
                  <Text style={styles.muted}>Sem nascer ou pôr do sol nesta data (sol da meia-noite ou noite polar).</Text>
                )}
              </Card>

              <Card style={styles.section}>
                <Text style={styles.sectionTitle}>🌆 Crepúsculos</Text>
                <View style={styles.tableHeader}>
                  <Text style={[styles.rowLabel, { flex: 1 }]}>Tipo</Text>
                  <Text style={styles.colHead}>Manhã</Text>
                  <Text style={styles.colHead}>Noite</Text>
                </View>
                {[
                  ['Civil', times.civilTwilightBegin, times.civilTwilightEnd],
                  ['Náutico', times.nauticalTwilightBegin, times.nauticalTwilightEnd],
                  ['Astronômico', times.astronomicalTwilightBegin, times.astronomicalTwilightEnd],
                ].map(([label, begin, end]) => (
                  <View key={label} style={styles.tableRow} accessibilityLabel={`Crepúsculo ${label.toLowerCase()}: manhã ${formatTime(begin)}, noite ${formatTime(end)}`}>
                    <Text style={[styles.rowLabel, { flex: 1 }]}>{label}</Text>
                    <Text style={styles.colValue}>{formatTime(begin)}</Text>
                    <Text style={styles.colValue}>{formatTime(end)}</Text>
                  </View>
                ))}
              </Card>

              <Text style={styles.note}>
                Horários no fuso do local ({place.timezone || 'UTC'}). Fonte: Sunrise-Sunset API e Open-Meteo.
              </Text>
            </>
          )}
        </>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  chips: { gap: 8, paddingRight: 8 },
  results: { gap: 4, paddingVertical: 8 },
  result: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: 2 },
  resultName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  muted: { color: colors.textMuted, fontSize: 13 },
  errorText: { color: colors.danger, fontSize: 14 },
  placeCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  placeName: { color: colors.text, fontSize: 24, fontWeight: '900' },
  coords: { color: colors.textMuted, fontSize: 12 },
  saveButton: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: colors.primary },
  saveButtonActive: { backgroundColor: colors.primary },
  saveText: { color: colors.accent, fontWeight: '800', fontSize: 13 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dateButtonText: { color: colors.text, fontSize: 26, lineHeight: 30 },
  dateCenter: { flex: 1, alignItems: 'center', gap: 2 },
  dateText: { color: colors.text, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  todayLink: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  sunCard: { gap: 12 },
  sunHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  sunLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  sunBig: { fontSize: 26, fontWeight: '900' },
  sunFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  delta: { color: colors.textMuted, fontSize: 13 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 10, alignItems: 'center', gap: 2 },
  tileEmoji: { fontSize: 18 },
  tileValue: { color: colors.text, fontSize: 15, fontWeight: '900', textAlign: 'center' },
  tileLabel: { color: colors.textMuted, fontSize: 11, textAlign: 'center' },
  section: { gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowLabel: { color: colors.textMuted, fontSize: 14 },
  rowValue: { color: colors.text, fontSize: 14, fontWeight: '700' },
  tableHeader: { flexDirection: 'row', paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  tableRow: { flexDirection: 'row', paddingVertical: 6 },
  colHead: { width: 70, textAlign: 'right', color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  colValue: { width: 70, textAlign: 'right', color: colors.text, fontSize: 14, fontWeight: '700' },
  note: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
})
