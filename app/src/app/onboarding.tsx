import { Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { markIntroSeen } from '../seen';
import { Button, colors, Logo } from '../ui';

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const go = async (to: '/welcome' | '/login') => {
    await markIntroSeen();
    router.replace(to);
  };
  return (
    <LinearGradient colors={[colors.navy, '#05102f']} style={{ flex: 1 }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center', padding: 24, paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24, alignItems: 'center', gap: 14 }}>
        <Logo size={52} light />
        <Text style={{ color: '#fff', fontSize: 18, textAlign: 'center', lineHeight: 26 }}>Habillez-vous avec style{'\n'}Vivez mieux</Text>
        <Image source={require('../../assets/illustrations/splash.png')} style={{ flex: 1, width: '100%' }} resizeMode="contain" />
        <View style={{ height: 6, width: '100%', flexDirection: 'row', borderRadius: 3, overflow: 'hidden' }}>
          {[colors.danger, colors.accent, colors.yellow].map((c) => <View key={c} style={{ flex: 1, backgroundColor: c }} />)}
        </View>
        <View style={{ width: '100%', gap: 10 }}>
          <Button title="Commencer" variant="white" onPress={() => go('/welcome')} />
          <Text accessibilityRole="button" style={{ color: '#fff', textAlign: 'center', fontWeight: '700', padding: 8 }} onPress={() => go('/login')}>Se connecter</Text>
        </View>
      </View>
    </LinearGradient>
  );
}
