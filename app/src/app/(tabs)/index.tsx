import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../../api';
import { ICONS } from '../../categories';
import { discount, ProductGrid } from '../../ProductGrid';
import { useSession } from '../../session';
import { CartButton, colors, Icon, Input, Loading, Logo, NavyHeader, s, useLoad } from '../../ui';
import type { Category, Product } from '../../types';

export default function Home() {
  const { unread } = useSession();
  const [search, setSearch] = useState('');
  const width = useWindowDimensions().width;
  const categories = useLoad(() => api<Category[]>('/categories'));
  const trending = useLoad(() => api<Product[]>('/products'));
  const deals = useLoad(() => api<Product[]>('/products?deals=1'));
  const best = Math.max(0, ...(deals.data ?? []).map(discount));
  const submit = () => router.push(`/products?search=${encodeURIComponent(search.trim())}`);

  const header = (
    <View style={{ gap: 16, padding: 8 }}>
      <Pressable onPress={() => router.push(best ? '/deals' : '/products')}>
        <LinearGradient colors={['#0b3aa8', colors.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 20, gap: 8, overflow: 'hidden' }}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }}>{best ? `Grosses promos\nJusqu’à -${best}%` : 'Nouveautés\nà découvrir'}</Text>
          <Text style={{ alignSelf: 'flex-start', backgroundColor: colors.yellow, color: colors.navy, fontWeight: '800', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18, overflow: 'hidden' }}>
            Acheter →
          </Text>
          <View style={{ position: 'absolute', right: -6, bottom: -10, opacity: 0.25 }}><Icon name="shirt" size={width < 500 ? 130 : 160} color="#fff" /></View>
        </LinearGradient>
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {categories.data?.map((c) => (
          <Pressable key={c.id} style={{ width: 72, alignItems: 'center', gap: 6 }} onPress={() => router.push(`/products?category=${c.id}`)}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={ICONS[c.name] ?? 'grid'} size={26} color={colors.accent} />
            </View>
            <Text numberOfLines={2} style={{ fontSize: 11, textAlign: 'center' }}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={s.between}>
        <Text style={s.h2}>Articles tendance</Text>
        <Text accessibilityRole="button" style={s.link} onPress={() => router.push('/products')}>Tout voir →</Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <NavyHeader>
        <View style={s.between}>
          <Logo size={28} light />
          <View style={[s.row, { gap: 16 }]}>
            <Pressable accessibilityLabel="Notifications" onPress={() => router.push('/notifications')}>
              <Icon name="notifications" size={22} color="#fff" />
              {!!unread && <Text style={s.count}>{unread}</Text>}
            </Pressable>
            <CartButton color="#fff" />
          </View>
        </View>
        <Input icon="search" placeholder="Rechercher sur La Sape…" value={search} onChangeText={setSearch} returnKeyType="search" onSubmitEditing={submit} />
      </NavyHeader>
      {!trending.data ? <Loading error={trending.error} /> : <ProductGrid products={trending.data.slice(0, 8)} header={header} />}
    </View>
  );
}
