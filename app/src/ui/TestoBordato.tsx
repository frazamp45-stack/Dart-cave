import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Testo } from './Testo';
import { colori } from './tema';

const GIRO = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];

/**
 * Testo con il contorno scuro, come i numeri sulle maglie: si legge sopra
 * qualsiasi disegno. Il contorno sono otto copie appena spostate, perché
 * React Native non ha il bordo del testo. Con `bordo` 0 è un testo normale.
 */
export function TestoBordato({ bordo, style, ...props }: ComponentProps<typeof Testo> & { bordo: number }) {
  if (!bordo) return <Testo {...props} style={style} />;
  return (
    <View style={stili.stretto}>
      {GIRO.map(([x, y]) => (
        <Testo key={`${x} ${y}`} {...props} accessible={false} aria-hidden importantForAccessibility="no"
          style={[style, stili.copia, { left: x * bordo, right: -x * bordo, top: y * bordo }]} />
      ))}
      <Testo {...props} style={style} />
    </View>
  );
}

const stili = StyleSheet.create({
  stretto: { flexShrink: 1 },
  copia: { position: 'absolute', color: colori.sfondo },
});
