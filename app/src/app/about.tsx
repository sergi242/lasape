import { View } from 'react-native';
import { useTheme } from '../theme';
import { Logo, Screen, Text } from '../ui';

export default function About() {
  const { s } = useTheme();
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 32 }}>
        <Logo size={40} />
        <Text style={[s.muted, { textAlign: 'center' }]}>La place de marché des vêtements : vendeurs, clients et livreurs.</Text>
        <Text style={s.muted}>Version 1.0.0</Text>
      </View>
      <View style={s.card}>
        <Text style={s.h2}>Crédits photos</Text>
        <Text style={[s.muted, { fontSize: 12 }]}>
          Photos d’accueil : Open Images, licence CC BY 2.0 (creativecommons.org/licenses/by/2.0), redimensionnées et recadrées. Auteurs : PV KS,
          foeoc kannilc, torbakhopper, ~PurseStrings~ Shop.
        </Text>
      </View>
    </Screen>
  );
}
