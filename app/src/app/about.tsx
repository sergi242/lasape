import { Text, View } from 'react-native';
import { Logo, s, Screen } from '../ui';

export default function About() {
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 32 }}>
        <Logo size={40} />
        <Text style={[s.muted, { textAlign: 'center' }]}>La place de marché des vêtements : vendeurs, clients et livreurs.</Text>
        <Text style={s.muted}>Version 1.0.0</Text>
      </View>
    </Screen>
  );
}
