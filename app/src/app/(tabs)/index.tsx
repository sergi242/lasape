import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../api';
import { ProductGrid } from '../../ProductGrid';
import { money, useSession } from '../../session';
import { Chip, colors, Icon, IconButton, IconName, Input, Loading, s, useLoad } from '../../ui';
import type { Category, Product } from '../../types';

const SORTS = [['new', 'Nouveautés'], ['price_asc', 'Prix croissant'], ['price_desc', 'Prix décroissant']] as const;
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const PRICES: [string, number | undefined, number | undefined][] = [
  ['Moins de 5 000', undefined, 4999], ['5 000 – 15 000', 5000, 15000], ['Plus de 15 000', 15001, undefined],
];
const ICONS: Record<string, IconName> = {
  Femme: 'woman-outline', Homme: 'man-outline', Enfant: 'happy-outline', Chaussures: 'footsteps-outline',
  Sacs: 'bag-handle-outline', Accessoires: 'glasses-outline', 'Traditionnel & Pagne': 'color-palette-outline',
};

export default function Home() {
  const { config } = useSession();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<number>();
  const [sort, setSort] = useState<string>('new');
  const [size, setSize] = useState<string>();
  const [price, setPrice] = useState<number>();
  const [filters, setFilters] = useState(false);
  const [more, setMore] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const categories = useLoad(() => api<Category[]>('/categories'));

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const url = (p: number) => {
    const [, min, max] = price === undefined ? [] : PRICES[price];
    const params = { sort, page: p, category, search: query || undefined, size, min, max };
    return '/products?' + Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&');
  };
  const first = useLoad(async () => {
    const list = await api<Product[]>(url(1));
    setMore([]);
    setPage(1);
    return list;
  }, [query, category, sort, size, price]);

  const loadMore = async () => {
    if ((first.data?.length ?? 0) + more.length < page * 20) return;
    const next = page + 1;
    setPage(next);
    const list = await api<Product[]>(url(next)).catch(() => []);
    setMore((m) => [...m, ...list]);
  };

  const active = (size ? 1 : 0) + (price !== undefined ? 1 : 0) + (sort !== 'new' ? 1 : 0);
  const header = (
    <View style={{ gap: 14, padding: 5, paddingBottom: 8 }}>
      {!query && !category && (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>La Sape</Text>
          <Text style={styles.bannerText}>Habillez-vous avec style. Payez par Mobile Money, on vous livre.</Text>
          {!!config.deliveryFee && <Text style={styles.bannerTag}>Livraison {money(config.deliveryFee, config.currency)} par vendeur</Text>}
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
        {[{ id: 0, name: 'Tout' }, ...(categories.data ?? [])].map((c) => {
          const on = (category ?? 0) === c.id;
          return (
            <Pressable key={c.id} style={styles.category} onPress={() => setCategory(c.id || undefined)}>
              <View style={[styles.circle, on && { backgroundColor: colors.primary }]}>
                <Icon name={ICONS[c.name] ?? 'grid-outline'} size={24} color={on ? '#fff' : colors.primary} />
              </View>
              <Text numberOfLines={2} style={{ fontSize: 12, textAlign: 'center', fontWeight: on ? '700' : '400' }}>{c.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {filters && (
        <View style={s.card}>
          <Text style={s.h2}>Trier</Text>
          <View style={s.row}>{SORTS.map(([k, label]) => <Chip key={k} label={label} active={sort === k} onPress={() => setSort(k)} />)}</View>
          <Text style={s.h2}>Taille</Text>
          <View style={s.row}>{SIZES.map((x) => <Chip key={x} label={x} active={size === x} onPress={() => setSize(size === x ? undefined : x)} />)}</View>
          <Text style={s.h2}>Prix (FCFA)</Text>
          <View style={s.row}>{PRICES.map(([label], i) => <Chip key={label} label={label} active={price === i} onPress={() => setPrice(price === i ? undefined : i)} />)}</View>
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <View style={styles.topInner}>
          <Input icon="search" placeholder="Rechercher un vêtement…" value={search} onChangeText={setSearch} style={{ flex: 1 }} />
          <IconButton icon="options-outline" label="Filtres" color={active ? colors.accent : colors.primary} onPress={() => setFilters(!filters)} />
        </View>
      </View>
      {!first.data && first.error ? <Loading error={first.error} /> : (
        <ProductGrid products={[...(first.data ?? []), ...more]} header={header} onEnd={loadMore} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: colors.card, paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1, borderColor: colors.border },
  topInner: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%', maxWidth: 1076, alignSelf: 'center' },
  banner: { backgroundColor: colors.primary, borderRadius: 20, padding: 20, gap: 6 },
  bannerTitle: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: 1 },
  bannerText: { color: '#e8e8e8', fontSize: 14 },
  bannerTag: { alignSelf: 'flex-start', marginTop: 6, backgroundColor: colors.accent, color: '#fff', fontWeight: '700', fontSize: 12, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, overflow: 'hidden' },
  category: { width: 68, alignItems: 'center', gap: 6 },
  circle: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});
