import { Image, ImageSourcePropType, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Button, Logo, Text } from '../ui';

const Tile = ({ source }: { source: ImageSourcePropType }) => (
  <View style={{ flex: 1, borderRadius: 22, overflow: 'hidden' }}>
    <Image source={source} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
  </View>
);

export default function Welcome() {
  const { colors, s } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center', padding: 24, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 16, gap: 12 }}>
        <Logo />
        <Text style={s.h1}>Bienvenue</Text>
        <Text style={[s.muted, { fontSize: 13 }]}>Les vêtements de vendeurs près de chez vous, livrés à votre porte.</Text>
        <View style={{ flex: 1, flexDirection: 'row', gap: 10, minHeight: 200 }}>
          <Tile source={require('../../assets/photos/sac.jpg')} />
          <View style={{ flex: 1, gap: 10 }}>
            <Tile source={require('../../assets/photos/sandale.jpg')} />
            <Tile source={require('../../assets/photos/chapeau.jpg')} />
          </View>
        </View>
        <Button title="Créer un compte" onPress={() => router.push('/login?mode=register')} />
        <Button title="Se connecter" variant="outline" onPress={() => router.push('/login')} />
        <Text accessibilityRole="button" style={[s.link, { textAlign: 'center', padding: 6 }]} onPress={() => router.replace('/')}>Continuer sans compte</Text>
      </View>
    </View>
  );
}
