import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { money, useSession } from './session';
import { colors, Empty, Icon, notify, Photo, s } from './ui';
import type { Product } from './types';

export const discount = (p: { price: number; old_price: number | null }) => (p.old_price ? Math.round((1 - p.price / p.old_price) * 100) : 0);

export function Card({ item }: { item: Product }) {
  const { config, user, favorites, toggleFavorite } = useSession();
  const favorite = favorites.includes(item.id);
  return (
    <View style={styles.card}>
      <Pressable onPress={() => router.push(`/product/${item.id}`)}>
        <Photo uri={item.images[0]} style={styles.photo} />
        {item.stock === 0 && <Text style={styles.soldOut}>Épuisé</Text>}
        {!!item.old_price && item.stock > 0 && <Text style={[styles.soldOut, { backgroundColor: colors.danger }]}>-{discount(item)}%</Text>}
        <View style={{ padding: 10, gap: 3 }}>
          <Text numberOfLines={1}>{item.title}</Text>
          <View style={s.row}>
            <Text style={s.price}>{money(item.price, config.currency)}</Text>
            {!!item.old_price && <Text style={s.old}>{money(item.old_price, config.currency)}</Text>}
          </View>
          <Text numberOfLines={1} style={[s.muted, { fontSize: 12 }]}>
            {item.review_count ? `★ ${item.rating} (${item.review_count}) · ` : ''}{item.seller_name}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        style={styles.heart}
        onPress={() => (user ? toggleFavorite(item.id).catch((e) => notify(e.message)) : router.push('/welcome'))}
      >
        <Icon name={favorite ? 'heart' : 'heart-outline'} color={favorite ? colors.accent : colors.primary} />
      </Pressable>
    </View>
  );
}

export function ProductGrid({ products, header, onEnd, empty = 'Aucun article trouvé.' }: {
  products: Product[]; header?: React.ReactElement; onEnd?: () => void; empty?: string;
}) {
  const width = Math.min(useWindowDimensions().width, 1100);
  const columns = Math.max(2, Math.floor(width / 230));
  return (
    <FlatList
      key={columns}
      numColumns={columns}
      data={products}
      keyExtractor={(p) => String(p.id)}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 8, width: '100%', maxWidth: 1100, alignSelf: 'center' }}
      ListHeaderComponent={header}
      ListEmptyComponent={<Empty icon="shirt-outline" title={empty} />}
      onEndReached={onEnd}
      renderItem={({ item }) => (
        <View style={{ width: `${100 / columns}%`, padding: 5 }}>
          <Card item={item} />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  photo: { width: '100%', aspectRatio: 3 / 4 },
  heart: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  soldOut: { position: 'absolute', top: 10, left: 8, backgroundColor: colors.primary, color: '#fff', fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
});
