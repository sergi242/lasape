import { Image, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { markIntroSeen } from '../seen';
import { useTheme } from '../theme';
import { Button, Logo, Text, WaxStrip } from '../ui';

export default function Onboarding() {
  const { colors, s, head } = useTheme();
  const insets = useSafeAreaInsets();
  const go = async (to: '/welcome' | '/login') => {
    await markIntroSeen();
    router.replace(to);
  };
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center', paddingTop: insets.top + 16, paddingBottom: insets.bottom + 18 }}>
        <View style={{ alignItems: 'center' }}><Logo size={36} /></View>
        <View style={{ flex: 1, margin: 18, borderTopLeftRadius: 180, borderTopRightRadius: 180, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' }}>
          <Image source={require('../../assets/photos/costume.jpg')} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        </View>
        <WaxStrip />
        <View style={{ paddingHorizontal: 24, paddingTop: 14, gap: 10 }}>
          <Text style={{ fontFamily: head, fontSize: 28, lineHeight: 34, textAlign: 'center' }}>L’art d’être élégant</Text>
          <Text style={[s.muted, { textAlign: 'center', fontSize: 13 }]}>Achetez, vendez, et faites-vous livrer. Payez par Mobile Money.</Text>
          <Button title="Commencer" onPress={() => go('/welcome')} />
          <Text accessibilityRole="button" style={[s.link, { textAlign: 'center', padding: 6 }]} onPress={() => go('/login')}>Se connecter</Text>
        </View>
      </View>
    </View>
  );
}
