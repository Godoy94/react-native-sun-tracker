import { useState } from 'react'
import { Image, StyleSheet, Text, View, type ImageStyle, type StyleProp } from 'react-native'
import { colors } from '../theme/colors'

interface Props {
  uri: string | null | undefined
  label: string
  style?: StyleProp<ImageStyle>
  fallback?: string
}

/** Imagem remota com espaço reservado quando não há URL ou o carregamento falha. */
export function RemoteImage({ uri, label, style, fallback }: Props) {
  const [failedUri, setFailedUri] = useState<string | null>(null)
  const showFallback = !uri || failedUri === uri
  if (showFallback) {
    return (
      <View style={[style, styles.fallback]} accessibilityLabel={`${label} (sem imagem)`}>
        <Text style={styles.fallbackText}>{fallback ?? label.slice(0, 2).toUpperCase()}</Text>
      </View>
    )
  }
  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode="contain"
      accessibilityLabel={label}
      onError={() => setFailedUri(uri)}
    />
  )
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  fallbackText: { color: colors.accent, fontSize: 28, fontWeight: '900' },
})
