import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { api } from '../../api';
import { ProductGrid } from '../../ProductGrid';
import { Chip, Input, Loading, s, useLoad } from '../../ui';
import type { Category, Product } from '../../types';

const SORTS = [['new', 'Nouveautés'], ['price_asc', 'Prix ↑'], ['price_desc', 'Prix ↓']] as const;

export default function Home() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<number>();
  const [sort, setSort] = useState<string>('new');
  const [query, setQuery] = useState('');
  const [more, setMore] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const categories = useLoad(() => api<Category[]>('/categories'));

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const url = (p: number) =>
    `/products?sort=${sort}&page=${p}${category ? `&category=${category}` : ''}${query ? `&search=${encodeURIComponent(query)}` : ''}`;
  const first = useLoad(async () => {
    const list = await api<Product[]>(url(1));
    setMore([]);
    setPage(1);
    return list;
  }, [query, category, sort]);

  const loadMore = async () => {
    if ((first.data?.length ?? 0) + more.length < page * 20) return;
    const next = page + 1;
    setPage(next);
    const list = await api<Product[]>(url(next)).catch(() => []);
    setMore((m) => [...m, ...list]);
  };

  const header = (
    <View style={{ gap: 8, padding: 6 }}>
      <Input placeholder="Rechercher un vêtement…" value={search} onChangeText={setSearch} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Tout" active={!category} onPress={() => setCategory(undefined)} />
        {categories.data?.map((c) => <Chip key={c.id} label={c.name} active={category === c.id} onPress={() => setCategory(c.id)} />)}
      </ScrollView>
      <View style={s.row}>{SORTS.map(([k, label]) => <Chip key={k} label={label} active={sort === k} onPress={() => setSort(k)} />)}</View>
    </View>
  );

  if (!first.data && first.error) return <Loading error={first.error} />;
  return <ProductGrid products={[...(first.data ?? []), ...more]} header={header} onEnd={loadMore} />;
}
