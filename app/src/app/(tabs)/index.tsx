import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../api';
import { ICONS } from '../../categories';
import { discount, ProductGrid } from '../../ProductGrid';
import { useSession } from '../../session';
import { useTheme } from '../../theme';
import { Icon, Input, Loading, Logo, Photo, RoundButton, Text, useLoad, WaxStrip } from '../../ui';
import type { Category, Product } from '../../types';

export default function Home() {
  const { user, unread } = useSession();
  const { colors, s, dark, head } = useTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const categories = useLoad(() => api<Category[]>('/categories'));
  const trending = useLoad(() => api<Product[]>('/products'));
  const deals = useLoad(() => api<Product[]>('/products?deals=1'));
  const best = Math.max(0, ...(deals.data ?? []).map(discount));
  const heroImage = (deals.data?.[0] ?? trending.data?.[0])?.images[0];

  const header = (
    <View style={{ paddingTop: insets.top + 10, gap: 12, marginHorizontal: -11 }}>
      <View style={[s.between, { paddingHorizontal: 18 }]}>
        <View>
          <Text style={[s.muted, { fontSize: 12 }]}>{dark ? 'Bonsoir' : 'Mbote'}{user ? `, ${user.name.split(' ')[0]}` : ''}</Text>
          <Logo />
        </View>
        <RoundButton icon="notifications-outline" label="Notifications" badge={unread} onPress={() => router.push('/notifications')} />
      </View>
      <View style={{ paddingHorizontal: 18 }}>
        <Input
          icon="search" placeholder="Rechercher un article…" value={search} onChangeText={setSearch} returnKeyType="search"
          onSubmitEditing={() => router.push(`/products?search=${encodeURIComponent(search.trim())}`)}
        />
      </View>
      <Pressable
        onPress={() => router.push(best ? '/deals' : '/products')}
        style={{ marginHorizontal: 18, height: 170, borderRadius: 24, backgroundColor: colors.hero, flexDirection: 'row', overflow: 'hidden' }}
      >
        <View style={{ flex: 1, padding: 18, justifyContent: 'center', gap: 8 }}>
          <Text style={{ fontFamily: head, fontSize: 26, lineHeight: 30, color: colors.heroInk }}>
            {dark ? 'Élégance\ndu soir' : 'La fête\ndu style'}
          </Text>
          <Text style={{ fontSize: 12, color: colors.heroInk }}>{best ? `Jusqu’à -${best} %` : 'Les nouveautés sont là'}</Text>
          <Text style={{ alignSelf: 'flex-start', backgroundColor: colors.heroButton, color: colors.heroButtonInk, fontSize: 12, fontWeight: '600', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, overflow: 'hidden' }}>
            Découvrir →
          </Text>
        </View>
        {heroImage && <Photo uri={heroImage} style={{ width: '45%', maxWidth: 260, height: 152, marginTop: 18, borderTopLeftRadius: 80 }} />}
      </Pressable>
      <WaxStrip />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 14 }}>
        {categories.data?.map((c) => (
          <Pressable key={c.id} style={{ width: 70, alignItems: 'center', gap: 5 }} onPress={() => router.push(`/products?category=${c.id}`)}>
            <View style={{ width: 58, height: 58, borderRadius: 29, borderWidth: 2, borderColor: colors.yellow, padding: 2 }}>
              {c.image ? (
                <Photo uri={c.image} style={{ width: 50, height: 50, borderRadius: 25 }} />
              ) : (
                <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={ICONS[c.name] ?? 'grid'} size={24} color={colors.accent} />
                </View>
              )}
            </View>
            <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600' }}>{c.name.split(' ')[0]}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={[s.between, { paddingHorizontal: 18, paddingBottom: 4 }]}>
        <Text style={s.h2}>Coups de cœur</Text>
        <Text accessibilityRole="button" style={[s.link, { fontSize: 12 }]} onPress={() => router.push('/products')}>Tout voir</Text>
      </View>
    </View>
  );

  if (!trending.data) return <Loading error={trending.error} />;
  return <ProductGrid products={trending.data.slice(0, 8)} header={header} />;
}
