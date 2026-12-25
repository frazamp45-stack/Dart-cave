import { TextInput, type TextInputProps } from 'react-native';
import { colori, raggio, spazi } from '@/ui/tema';
import { Testo } from '@/ui/Testo';

export function Campo({ titolo, ...props }: TextInputProps & { titolo: string }) {
  return (
    <>
      <Testo variante="nota">{titolo}</Testo>
      <TextInput accessibilityLabel={titolo} placeholder={titolo} autoCapitalize="none" autoCorrect={false}
        placeholderTextColor={colori.testoTenue} {...props}
        style={{ backgroundColor: colori.superficieAlta, padding: spazi.m, borderRadius: raggio.icona, color: colori.testo, fontSize: 17 }} />
    </>
  );
}
