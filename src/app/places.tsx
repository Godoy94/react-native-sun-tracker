import { useRouter } from 'expo-router'
import { useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { NavTabs } from '../components/NavTabs'
import { Button, MessageState } from '../components/ui'
import { usePlacesStore } from '../store/placesStore'
import { colors } from '../theme/colors'
import { formatCoords, placeSubtitle } from '../utils/solar'

export default function PlacesScreen() {
  const router = useRouter()
  const saved = usePlacesStore((s) => s.saved)
  const removeSaved = usePlacesStore((s) => s.removeSaved)
  const clearSaved = usePlacesStore((s) => s.clearSaved)
  const setLastPlace = usePlacesStore((s) => s.setLastPlace)
  const [confirmClear, setConfirmClear] = useState(false)

  return (
    <View style={styles.screen}>
      <FlatList
        data={saved}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <NavTabs active="places" />
            <Text style={styles.title}>Locais salvos</Text>
            <Text style={styles.hint}>
              {saved.length === 0
                ? 'Salve cidades para consultar os horários solares com um toque. Ficam guardadas no aparelho.'
                : `${saved.length} ${saved.length === 1 ? 'local salvo' : 'locais salvos'} no aparelho. Toque para ver os horários.`}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              setLastPlace(item)
              router.replace({ pathname: '/', params: { place: JSON.stringify(item) } })
            }}
            accessibilityRole="button"
            accessibilityLabel={`Ver horários de ${item.name}`}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.pin}>📍</Text>
            <View style={styles.body}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.subtitle}>{placeSubtitle(item)}</Text>
              <Text style={styles.coords}>
                {formatCoords(item.latitude, item.longitude)} · {item.timezone || 'UTC'}
              </Text>
            </View>
            <Pressable
              onPress={() => removeSaved(item.id)}
              accessibilityRole="button"
              accessibilityLabel={`Remover ${item.name} dos locais salvos`}
              hitSlop={8}
              style={styles.remove}
            >
              <Text style={styles.removeText}>✕</Text>
            </Pressable>
          </Pressable>
        )}
        ListEmptyComponent={
          <MessageState
            emoji="🗺️"
            title="Nenhum local salvo"
            hint="Na tela de horários, toque em “📍 Salvar” para guardar uma cidade aqui."
            actionLabel="Buscar uma cidade"
            onAction={() => router.replace('/')}
          />
        }
        ListFooterComponent={
          saved.length > 0 ? (
            <View style={styles.footer}>
              {confirmClear ? (
                <>
                  <Text style={styles.hint}>Remover todos os locais salvos?</Text>
                  <View style={styles.confirmRow}>
                    <Button label="Cancelar" variant="secondary" onPress={() => setConfirmClear(false)} style={{ flex: 1 }} />
                    <Button
                      label="Sim, limpar"
                      onPress={() => {
                        clearSaved()
                        setConfirmClear(false)
                      }}
                      style={{ flex: 1 }}
                    />
                  </View>
                </>
              ) : (
                <Button label="Limpar locais salvos" variant="ghost" onPress={() => setConfirmClear(true)} />
              )}
            </View>
          ) : undefined
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 10, paddingBottom: 40 },
  header: { gap: 8, marginBottom: 4 },
  title: { color: colors.text, fontSize: 24, fontWeight: '900', marginTop: 4 },
  hint: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 14 },
  pin: { fontSize: 24 },
  body: { flex: 1, gap: 2, paddingRight: 24 },
  name: { color: colors.text, fontSize: 17, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: 13 },
  coords: { color: colors.textMuted, fontSize: 11 },
  remove: { position: 'absolute', right: 12, top: 12 },
  removeText: { color: colors.textMuted, fontSize: 16 },
  footer: { gap: 10, marginTop: 8 },
  confirmRow: { flexDirection: 'row', gap: 10 },
})
