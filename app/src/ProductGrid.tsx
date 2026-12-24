import { FlatList, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { money, useSession } from './session';
import { Photo, s } from './ui';
import type { Product } from './types';

export function ProductGrid({ products, header, onEnd }: { products: Product[]; header?: React.ReactElement; onEnd?: () => void }) {
  const { config } = useSession();
  const width = Math.min(useWindowDimensions().width, 1100);
  const columns = Math.max(2, Math.floor(width / 220));
  return (
    <FlatList
      key={columns}
      numColumns={columns}
      data={products}
      keyExtractor={(p) => String(p.id)}
      style={{ backgroundColor: '#fff' }}
      contentContainerStyle={{ padding: 8, width: '100%', maxWidth: 1100, alignSelf: 'center' }}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text style={[s.muted, { textAlign: 'center', padding: 24 }]}>Aucun article.</Text>}
      onEndReached={onEnd}
      renderItem={({ item }) => (
        <Pressable style={{ width: `${100 / columns}%`, padding: 6 }} onPress={() => router.push(`/product/${item.id}`)}>
          <Photo uri={item.images[0]} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 10 }} />
          <View style={{ paddingTop: 6 }}>
            <Text numberOfLines={1}>{item.title}</Text>
            <Text style={s.price}>{money(item.price, config.currency)}</Text>
            <Text style={s.muted}>{item.stock === 0 ? 'Épuisé' : item.review_count ? `★ ${item.rating} (${item.review_count})` : item.seller_name}</Text>
          </View>
        </Pressable>
      )}
    />
  );
}
