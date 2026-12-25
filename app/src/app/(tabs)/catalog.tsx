import { View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { useTheme } from '../../theme';
import { Button, Loading, Photo, RequireUser, Screen, Text, useAction, useLoad } from '../../ui';
import type { Product } from '../../types';

function Catalog() {
  const { config } = useSession();
  const { s } = useTheme();
  const { data, error, reload } = useLoad(() => api<Product[]>('/seller/products'));
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  return (
    <Screen footer={<Button title="+ Ajouter un article" onPress={() => router.push('/seller/edit')} />}>
      {!data.length && <Text style={s.muted}>Ajoutez votre premier article.</Text>}
      {data.map((p) => (
        <View key={p.id} style={[s.card, { flexDirection: 'row', gap: 13 }]}>
          <Photo uri={p.images[0]} style={{ width: 80, height: 100, borderRadius: 14 }} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text numberOfLines={1} style={{ fontWeight: '600' }}>{p.title}</Text>
            <Text style={s.price}>{money(p.price, config.currency)}</Text>
            <Text style={[s.muted, { fontSize: 12 }]}>{p.stock ? `Stock : ${p.stock}` : 'Épuisé'}</Text>
            <View style={s.row}>
              <Button title="Modifier" variant="outline" onPress={() => router.push(`/seller/edit?id=${p.id}`)} />
              <Button title="Retirer" variant="outline" disabled={busy} onPress={() => run(async () => {
                await api(`/products/${p.id}`, 'DELETE');
                await reload();
              })} />
            </View>
          </View>
        </View>
      ))}
    </Screen>
  );
}
export default () => <RequireUser><Catalog /></RequireUser>;
