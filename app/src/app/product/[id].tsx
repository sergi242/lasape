import { useState } from 'react';
import { ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../api';
import { discount } from '../../ProductGrid';
import { money, useSession } from '../../session';
import { useTheme } from '../../theme';
import { Button, CartButton, Chip, Icon, Input, Loading, notify, Photo, RoundButton, Screen, Text, useAction, useLoad } from '../../ui';
import type { CartItem, ProductDetail } from '../../types';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, config, favorites, toggleFavorite, setCart } = useSession();
  const { colors, s } = useTheme();
  const { data: p, error, reload } = useLoad(() => api<ProductDetail>(`/products/${id}`), [id]);
  const [color, setColor] = useState<string>();
  const [size, setSize] = useState<string>();
  const [slide, setSlide] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const { busy, run } = useAction();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, 720);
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
          {variant && (
            <Text accessibilityRole="button" style={[s.link, { textAlign: 'center' }]} onPress={needUser(async () => {
              await add(0);
              router.push(`/checkout?ids=${variant.id}`);
            })}>
              Acheter maintenant
            </Text>
          )}
        </>
      }
    >
      <View style={{ marginHorizontal: -18, marginTop: -18 }}>
        <ScrollView
          horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
          onScroll={(e) => setSlide(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {images.map((uri, i) => <Photo key={i} uri={uri} style={{ width, height: Math.min(width * 1.1, 520) }} />)}
        </ScrollView>
        <View style={{ position: 'absolute', top: insets.top + 10, left: 18, right: 18, flexDirection: 'row', justifyContent: 'space-between' }}>
          <RoundButton icon="chevron-back" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <RoundButton icon={favorite ? 'heart' : 'heart-outline'} color={colors.accent} label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} onPress={needUser(() => toggleFavorite(p.id))} />
            <RoundButton icon="share-outline" label="Partager" onPress={() => Share.share({ message: `${p.title} — ${money(p.price, config.currency)} sur La Sape` }).catch(() => notify('Partage indisponible sur cet appareil'))} />
            <CartButton />
          </View>
        </View>
        {images.length > 1 && (
          <View style={{ position: 'absolute', bottom: 38, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {images.map((_, i) => <View key={i} style={{ width: i === slide ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: '#fff', opacity: i === slide ? 1 : 0.5 }} />)}
          </View>
        )}
      </View>

      <View style={{ marginHorizontal: -18, marginTop: -36, paddingHorizontal: 22, paddingTop: 22, gap: 6, backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
        <Text style={[s.muted, { fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }]}>{p.seller_name}</Text>
        <View style={[s.between, { alignItems: 'flex-start' }]}>
          <Text style={[s.h1, { flex: 1 }]}>{p.title}</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[s.price, { fontSize: 23 }]}>{money(p.price, config.currency)}</Text>
            {!!p.old_price && <Text style={s.old}>{money(p.old_price, config.currency)} · -{discount(p)}%</Text>}
          </View>
        </View>
        <Text style={[s.muted, { fontSize: 12 }]}>
          {p.review_count ? <Text style={{ color: colors.yellow, fontSize: 12 }}>★ </Text> : null}
          {p.review_count ? `${p.rating} · ${p.review_count} avis` : 'Pas encore d’avis'}
          {p.stock ? '' : ' · Épuisé'}
        </Text>
      </View>

      {colorNames.length > 1 && (
        <>
          <Text style={{ fontWeight: '600', fontSize: 13 }}>Couleur</Text>
          <View style={s.row}>{colorNames.map((c) => <Chip key={c} label={c} active={selectedColor === c} onPress={() => setColor(c)} />)}</View>
        </>
      )}
      <Text style={{ fontWeight: '600', fontSize: 13 }}>Taille</Text>
      <View style={s.row}>{sizes.map((x) => <Chip key={x} label={x} active={size === x} disabled={!inStock(x)} onPress={() => setSize(x)} />)}</View>
      {variant && variant.stock <= 5 && <Text style={{ color: colors.accent, fontSize: 12 }}>Plus que {variant.stock} en stock</Text>}

      <View style={[s.row, { gap: 12, flexWrap: 'nowrap' }]}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.secondSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="bicycle" size={22} color={colors.second} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600', fontSize: 13 }}>Livraison {money(config.deliveryFee, config.currency)}</Text>
          <Text style={[s.muted, { fontSize: 11 }]}>Vous confirmez la réception avec un code</Text>
        </View>
      </View>

      {!!p.description && (
        <View style={s.card}>
          <Text style={s.h2}>Description</Text>
          <Text style={{ fontSize: 13 }}>{p.description}</Text>
        </View>
      )}

      <View style={s.card}>
        <Text style={s.h2}>Avis</Text>
        {!p.reviews.length && <Text style={[s.muted, { fontSize: 13 }]}>Pas encore d’avis.</Text>}
        {p.reviews.map((r, i) => (
          <View key={i} style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 8, gap: 2 }}>
            <Text style={{ fontSize: 13 }}><Text style={{ color: colors.yellow }}>{'★'.repeat(r.rating)}</Text>  {r.name}</Text>
            {!!r.comment && <Text style={{ fontSize: 13 }}>{r.comment}</Text>}
          </View>
        ))}
        {user && (
          <>
            <Text style={[s.muted, { fontSize: 12 }]}>Votre avis (après réception)</Text>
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
