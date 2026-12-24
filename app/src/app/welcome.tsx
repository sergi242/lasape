import { Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Logo, s } from '../ui';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center', padding: 24, paddingTop: insets.top + 32, paddingBottom: insets.bottom + 16, gap: 12 }}>
        <View style={{ alignItems: 'center' }}><Logo size={36} /></View>
        <Text style={[s.h1, { fontSize: 26 }]}>Bienvenue sur La Sape</Text>
        <Text style={s.muted}>Découvrez les vêtements de vendeurs près de chez vous, payez par Mobile Money.</Text>
        <Image source={require('../../assets/illustrations/welcome.png')} style={{ flex: 1, width: '100%' }} resizeMode="contain" />
        <Button title="Créer un compte" onPress={() => router.push('/login?mode=register')} />
        <Button title="Se connecter" variant="outline" onPress={() => router.push('/login')} />
        <Text accessibilityRole="button" style={[s.link, { textAlign: 'center', padding: 8 }]} onPress={() => router.replace('/')}>Continuer sans compte</Text>
      </View>
    </View>
  );
}
