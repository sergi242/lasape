import { Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { ICONS } from '../../categories';
import { useTheme } from '../../theme';
import { CartButton, Chip, Icon, Loading, Photo, Screen, useLoad, Text } from '../../ui';
import { Tabs } from 'expo-router/js-tabs';
import type { Category } from '../../types';

export default function Categories() {
  const { colors, s } = useTheme();
  const { data, error } = useLoad(() => api<Category[]>('/categories'));
  const columns = useWindowDimensions().width >= 600 ? 4 : 2;
  if (!data) return <Loading error={error} />;
  return (
    <Screen>
      <Tabs.Screen options={{ headerRight: () => <View style={{ paddingRight: 16 }}><CartButton /></View> }} />
      <View style={s.row}>
        <Chip label="Tout" active onPress={() => router.push('/products')} />
        {data.slice(0, 3).map((c) => <Chip key={c.id} label={c.name} onPress={() => router.push(`/products?category=${c.id}`)} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
        {data.map((c) => (
          <Pressable key={c.id} accessibilityLabel={`Catégorie ${c.name}`} style={{ width: `${100 / columns}%`, padding: 5 }} onPress={() => router.push(`/products?category=${c.id}`)}>
            <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 10, alignItems: 'center', gap: 8 }}>
              {c.image ? (
                <Photo uri={c.image} style={{ width: '100%', aspectRatio: 1.2, borderRadius: 10 }} />
              ) : (
                <View style={{ width: '100%', aspectRatio: 1.2, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={ICONS[c.name] ?? 'grid'} size={56} color={colors.accent} />
                </View>
              )}
              <Text numberOfLines={1} style={{ fontWeight: '700' }}>{c.name}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
