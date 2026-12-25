import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { api } from '../api';
import { ProductGrid } from '../ProductGrid';
import { useTheme } from '../theme';
import { CartButton, Chip, Input, Loading, useLoad } from '../ui';
import type { Category, Product } from '../types';

const SORTS = [['new', 'Nouveautés'], ['price_asc', 'Prix croissant'], ['price_desc', 'Prix décroissant']] as const;
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const PRICES: [string, number | undefined, number | undefined][] = [
  ['Moins de 5 000', undefined, 4999], ['5 000 – 15 000', 5000, 15000], ['Plus de 15 000', 15001, undefined],
];

export default function Products() {
  const { colors, s } = useTheme();
  const params = useLocalSearchParams<{ search?: string; category?: string }>();
  const [search, setSearch] = useState(params.search ?? '');
  const [query, setQuery] = useState(params.search ?? '');
  const [category, setCategory] = useState(params.category ? Number(params.category) : undefined);
  const [sort, setSort] = useState<string>('new');
  const [size, setSize] = useState<string>();
  const [price, setPrice] = useState<number>();
  const [open, setOpen] = useState<'category' | 'price' | 'size' | 'sort'>();
  const [more, setMore] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const categories = useLoad(() => api<Category[]>('/categories'));

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const url = (p: number) => {
    const [, min, max] = price === undefined ? [] : PRICES[price];
    const values = { sort, page: p, category, search: query || undefined, size, min, max };
    return '/products?' + Object.entries(values).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&');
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

  const pick = <T,>(set: (v: T) => void, value: T) => () => {
    set(value);
    setOpen(undefined);
  };
  const toggle = (k: typeof open) => () => setOpen(open === k ? undefined : k);
  const categoryName = categories.data?.find((c) => c.id === category)?.name;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: categoryName ?? 'Articles', headerRight: () => <CartButton /> }} />
      <View style={{ padding: 12, gap: 10, width: '100%', maxWidth: 1100, alignSelf: 'center' }}>
        <Input icon="search" placeholder="Rechercher un article…" value={search} onChangeText={setSearch} />
        <View style={s.row}>
          <Chip label={`${categoryName ?? 'Tout'} ▾`} active={!!category} onPress={toggle('category')} />
          <Chip label={`${price === undefined ? 'Prix' : PRICES[price][0]} ▾`} active={price !== undefined} onPress={toggle('price')} />
          <Chip label={`${size ?? 'Taille'} ▾`} active={!!size} onPress={toggle('size')} />
          <Chip label={`${SORTS.find(([k]) => k === sort)![1]} ▾`} onPress={toggle('sort')} />
        </View>
        {open && (
          <View style={[s.card, s.row]}>
            {open === 'category' && [{ id: 0, name: 'Tout' }, ...(categories.data ?? [])].map((c) => (
              <Chip key={c.id} label={c.name} active={(category ?? 0) === c.id} onPress={pick(setCategory, c.id || undefined)} />
            ))}
            {open === 'price' && PRICES.map(([label], i) => <Chip key={label} label={label} active={price === i} onPress={pick(setPrice, price === i ? undefined : i)} />)}
            {open === 'size' && SIZES.map((x) => <Chip key={x} label={x} active={size === x} onPress={pick(setSize, size === x ? undefined : x)} />)}
            {open === 'sort' && SORTS.map(([k, label]) => <Chip key={k} label={label} active={sort === k} onPress={pick(setSort, k)} />)}
          </View>
        )}
      </View>
      {!first.data ? <Loading error={first.error} /> : <ProductGrid products={[...first.data, ...more]} onEnd={loadMore} />}
    </View>
  );
}
