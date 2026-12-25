import { FlatList, Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { money, useSession } from './session';
import { useTheme } from './theme';
import { Empty, Icon, notify, Photo, Text } from './ui';
import type { Product } from './types';

export const discount = (p: { price: number; old_price: number | null }) => (p.old_price ? Math.round((1 - p.price / p.old_price) * 100) : 0);

export function Card({ item }: { item: Product }) {
  const { config, user, favorites, toggleFavorite } = useSession();
  const { colors, s } = useTheme();
  const favorite = favorites.includes(item.id);
  const tag = item.stock === 0 ? 'Épuisé' : item.old_price ? `-${discount(item)}%` : '';
  return (
    <View>
      <Pressable onPress={() => router.push(`/product/${item.id}`)}>
        <View style={[{ borderRadius: 20, backgroundColor: colors.card }, s.shadow]}>
          <Photo uri={item.images[0]} style={{ width: '100%', aspectRatio: 0.92, borderRadius: 20 }} />
        </View>
        {!!tag && (
          <Text style={{ position: 'absolute', left: 9, top: 11, backgroundColor: item.stock ? colors.accent : colors.primary, color: item.stock ? colors.onAccent : colors.bg, fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9, overflow: 'hidden' }}>
            {tag}
          </Text>
        )}
        <View style={{ paddingHorizontal: 3, paddingTop: 8 }}>
          <Text numberOfLines={1} style={{ fontSize: 12.5 }}>{item.title}</Text>
          <View style={[s.row, { gap: 6 }]}>
            <Text style={s.price}>{money(item.price, config.currency)}</Text>
            {!!item.old_price && <Text style={s.old}>{money(item.old_price, config.currency)}</Text>}
          </View>
          {!!item.review_count && <Text style={[s.muted, { fontSize: 11 }]}>★ {item.rating} ({item.review_count})</Text>}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        style={[s.round, { position: 'absolute', top: 9, right: 9, width: 32, height: 32 }]}
        onPress={() => (user ? toggleFavorite(item.id).catch((e) => notify(e.message)) : router.push('/welcome'))}
      >
        <Icon name={favorite ? 'heart' : 'heart-outline'} size={17} color={colors.accent} />
      </Pressable>
    </View>
  );
}

export function ProductGrid({ products, header, onEnd, empty = 'Aucun article trouvé.' }: {
  products: Product[]; header?: React.ReactElement; onEnd?: () => void; empty?: string;
}) {
  const { colors } = useTheme();
  const width = Math.min(useWindowDimensions().width, 1100);
  const columns = Math.max(2, Math.floor(width / 230));
  return (
    <FlatList
      key={columns}
      numColumns={columns}
      data={products}
      keyExtractor={(p) => String(p.id)}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingHorizontal: 11, paddingBottom: 16, width: '100%', maxWidth: 1100, alignSelf: 'center' }}
      ListHeaderComponent={header}
      ListEmptyComponent={<Empty icon="shirt-outline" title={empty} />}
      onEndReached={onEnd}
      renderItem={({ item }) => (
        <View style={{ width: `${100 / columns}%`, padding: 7 }}>
          <Card item={item} />
        </View>
      )}
    />
  );
}
