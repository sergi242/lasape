import { useState } from 'react';
import { ScrollView, Share, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../api';
import { discount } from '../../ProductGrid';
import { money, useSession } from '../../session';
import { Button, CartButton, Chip, colors, Icon, IconButton, Input, Loading, notify, Photo, s, Screen, useAction, useLoad } from '../../ui';
import type { CartItem, ProductDetail } from '../../types';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, config, favorites, toggleFavorite, setCart } = useSession();
  const { data: p, error, reload } = useLoad(() => api<ProductDetail>(`/products/${id}`), [id]);
  const [color, setColor] = useState<string>();
  const [size, setSize] = useState<string>();
  const [slide, setSlide] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const { busy, run } = useAction();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, 720) - 32;
  if (!p) return <Loading error={error} />;

  const favorite = favorites.includes(p.id);
  const colorNames = [...new Set(p.variants.map((v) => v.color))];
  const selectedColor = color ?? (colorNames.length === 1 ? colorNames[0] : undefined);
  const sizes = [...new Set(p.variants.map((v) => v.size))];
  const inStock = (sz: string) => p.variants.some((v) => v.size === sz && v.stock > 0 && (!selectedColor || v.color === selectedColor));
  const variant = p.variants.find((v) => v.color === selectedColor && v.size === size && v.stock > 0);
  const needUser = (fn: () => Promise<unknown>) => () => (user ? run(fn) : router.push('/welcome'));
  const images = p.images.length ? p.images : [undefined];
  // extra = 0 : « Acheter maintenant » garde la quantité déjà au panier (au moins 1).
  const add = async (extra: number) => {
    const cart = await api<CartItem[]>('/cart');
    const current = cart.find((i) => i.variant_id === variant!.id)?.quantity ?? 0;
    setCart(await api<CartItem[]>(`/cart/${variant!.id}`, 'PUT', { quantity: Math.max(1, current + extra) }));
  };

  return (
    <Screen
      footer={
        <>
          <Button
            title={!p.stock ? 'Épuisé' : variant ? 'Ajouter au panier' : 'Choisissez taille et couleur'}
            disabled={busy || !variant}
            onPress={needUser(async () => {
              await add(1);
              notify('Ajouté au panier');
            })}
          />
          <Button
            title="Acheter maintenant"
            variant="outline"
            disabled={busy || !variant}
            onPress={needUser(async () => {
              await add(0);
              router.push(`/checkout?ids=${variant!.id}`);
            })}
          />
        </>
      }
    >
      <View style={{ marginTop: insets.top }}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(e) => setSlide(Math.round(e.nativeEvent.contentOffset.x / width))}
          style={{ borderRadius: 18 }}
        >
          {images.map((uri, i) => <Photo key={i} uri={uri} style={{ width, height: width * 1.25 }} />)}
        </ScrollView>
        {images.length > 1 && (
          <Text style={{ position: 'absolute', bottom: 12, right: 12, color: '#fff', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' }}>
            {slide + 1} / {images.length}
          </Text>
        )}
        <View style={{ position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconButton icon="arrow-back" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <View style={s.row}>
            <IconButton icon={favorite ? 'heart' : 'heart-outline'} color={favorite ? colors.danger : colors.primary} label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} onPress={needUser(() => toggleFavorite(p.id))} />
            <IconButton icon="share-outline" label="Partager" onPress={() => Share.share({ message: `${p.title} — ${money(p.price, config.currency)} sur La Sape` }).catch(() => notify('Partage indisponible sur cet appareil'))} />
            <CartButton />
          </View>
        </View>
      </View>

      <View style={s.card}>
        <View style={s.row}>
          <Text style={[s.price, { fontSize: 26 }]}>{money(p.price, config.currency)}</Text>
          {!!p.old_price && (
            <>
              <Text style={s.old}>{money(p.old_price, config.currency)}</Text>
              <Text style={{ backgroundColor: colors.danger, color: '#fff', fontWeight: '800', fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' }}>-{discount(p)}%</Text>
            </>
          )}
        </View>
        <Text style={s.h1}>{p.title}</Text>
        {!!p.review_count && <Text><Text style={{ color: colors.yellow }}>★</Text> {p.rating} ({p.review_count} avis)</Text>}
        <View style={s.row}>
          <Text style={{ color: p.stock ? colors.success : colors.danger, fontWeight: '700' }}>{p.stock ? 'En stock' : 'Épuisé'}</Text>
          <Icon name="bicycle" size={16} color={colors.success} />
          <Text style={s.muted}>Livraison {money(config.deliveryFee, config.currency)}</Text>
        </View>
        <Text style={s.muted}>Vendu par {p.seller_name}</Text>
      </View>

      <View style={s.card}>
        <Text style={s.h2}>Couleur{selectedColor ? ` : ${selectedColor}` : ''}</Text>
        <View style={s.row}>{colorNames.map((c) => <Chip key={c} label={c} active={selectedColor === c} onPress={() => setColor(c)} />)}</View>
        <Text style={s.h2}>Taille</Text>
        <View style={s.row}>{sizes.map((x) => <Chip key={x} label={x} active={size === x} disabled={!inStock(x)} onPress={() => setSize(x)} />)}</View>
        {variant && variant.stock <= 5 && <Text style={{ color: colors.accent }}>Plus que {variant.stock} en stock</Text>}
      </View>

      {!!p.description && (
        <View style={s.card}>
          <Text style={s.h2}>Description</Text>
          <Text>{p.description}</Text>
        </View>
      )}

      <View style={s.card}>
        <Text style={s.h2}>Avis</Text>
        {!p.reviews.length && <Text style={s.muted}>Pas encore d’avis.</Text>}
        {p.reviews.map((r, i) => (
          <View key={i} style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 8, gap: 2 }}>
            <Text><Text style={{ color: colors.accent }}>{'★'.repeat(r.rating)}</Text>  {r.name}</Text>
            {!!r.comment && <Text>{r.comment}</Text>}
          </View>
        ))}
        {user && (
          <>
            <Text style={s.muted}>Votre avis (après réception)</Text>
            <View style={s.row}>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={`${n} ★`} active={rating === n} onPress={() => setRating(n)} />)}</View>
            <Input placeholder="Commentaire" value={comment} onChangeText={setComment} />
            <Button title="Publier l’avis" variant="outline" disabled={busy} onPress={() => run(async () => {
              await api(`/products/${p.id}/review`, 'PUT', { rating, comment });
              setComment('');
              await reload();
            })} />
          </>
        )}
      </View>
    </Screen>
  );
}
