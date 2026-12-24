import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { Button, Chip, Input, Loading, notify, Photo, s, Screen, useAction, useLoad } from '../../ui';
import type { CartItem, Product, ProductDetail } from '../../types';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, config } = useSession();
  const { data: p, error, reload } = useLoad(() => api<ProductDetail>(`/products/${id}`), [id]);
  const favorites = useLoad(async () => (user ? api<Product[]>('/favorites') : []), [user]);
  const [variantId, setVariantId] = useState<number>();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const { busy, run } = useAction();
  const width = Math.min(useWindowDimensions().width, 720) - 32;
  if (!p) return <Loading error={error} />;
  const favorite = favorites.data?.some((f) => f.id === p.id);
  const needUser = (fn: () => Promise<unknown>) => () => (user ? run(fn) : router.push('/profile'));

  return (
    <Screen>
      <ScrollView horizontal pagingEnabled>
        {(p.images.length ? p.images : [undefined]).map((uri, i) => (
          <Photo key={i} uri={uri} style={{ width, height: width * 1.2, borderRadius: 12 }} />
        ))}
      </ScrollView>
      <Text style={s.h1}>{p.title}</Text>
      <Text style={s.price}>{money(p.price, config.currency)}</Text>
      <Text style={s.muted}>Vendu par {p.seller_name}{p.review_count ? ` · ★ ${p.rating} (${p.review_count})` : ''}</Text>
      {!!p.description && <Text>{p.description}</Text>}

      <Text style={s.h2}>Taille et couleur</Text>
      <View style={s.row}>
        {p.variants.map((v) => (
          <Chip key={v.id} label={`${v.size} · ${v.color}${v.stock ? '' : ' (épuisé)'}`} active={variantId === v.id} onPress={() => v.stock && setVariantId(v.id)} />
        ))}
      </View>
      <Button
        title="Ajouter au panier"
        disabled={busy || !variantId}
        onPress={needUser(async () => {
          const cart = await api<CartItem[]>('/cart');
          const current = cart.find((i) => i.variant_id === variantId)?.quantity ?? 0;
          await api(`/cart/${variantId}`, 'PUT', { quantity: current + 1 });
          notify('Ajouté au panier');
        })}
      />
      <Button
        title={favorite ? '❤️ Retirer des favoris' : '🤍 Ajouter aux favoris'}
        variant="outline"
        disabled={busy}
        onPress={needUser(async () => {
          await api(`/favorites/${p.id}`, favorite ? 'DELETE' : 'PUT');
          await favorites.reload();
        })}
      />

      <Text style={s.h2}>Avis</Text>
      {!p.reviews.length && <Text style={s.muted}>Pas encore d’avis.</Text>}
      {p.reviews.map((r, i) => (
        <View key={i} style={s.card}>
          <Text>{'★'.repeat(r.rating)} — {r.name}</Text>
          {!!r.comment && <Text>{r.comment}</Text>}
        </View>
      ))}
      {user && (
        <View style={s.card}>
          <Text>Votre avis (après réception)</Text>
          <View style={s.row}>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={`${n} ★`} active={rating === n} onPress={() => setRating(n)} />)}</View>
          <Input placeholder="Commentaire" value={comment} onChangeText={setComment} />
          <Button title="Publier" variant="outline" disabled={busy} onPress={() => run(async () => {
            await api(`/products/${p.id}/review`, 'PUT', { rating, comment });
            setComment('');
            await reload();
          })} />
        </View>
      )}
    </Screen>
  );
}
