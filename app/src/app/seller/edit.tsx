import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../../api';
import { useTheme } from '../../theme';
import { Button, Chip, Input, notify, Photo, RequireUser, Screen, useAction, useLoad, Text } from '../../ui';
import type { Category, ProductDetail } from '../../types';

type Row = { size: string; color: string; stock: string };

function Edit() {
  const { s } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const categories = useLoad(() => api<Category[]>('/categories'));
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [categoryId, setCategoryId] = useState<number>();
  const [images, setImages] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([{ size: '', color: '', stock: '1' }]);
  const [loaded, setLoaded] = useState(!id);
  const { busy, run } = useAction();

  useEffect(() => {
    if (!id) return;
    api<ProductDetail>(`/products/${id}`).then((p) => {
      setTitle(p.title);
      setDescription(p.description);
      setPrice(String(p.price));
      setOldPrice(p.old_price ? String(p.old_price) : '');
      setCategoryId(p.category_id);
      setImages(p.images);
      setRows(p.variants.map((v) => ({ size: v.size, color: v.color, stock: String(v.stock) })));
      setLoaded(true);
    }).catch((e) => notify(e.message));
  }, [id]);

  const addImage = () =>
    run(async () => {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      if (res.canceled) return;
      const asset = res.assets[0];
      const form = new FormData();
      form.append('file', (Platform.OS === 'web' ? asset.file! : new File(asset.uri)) as unknown as Blob);
      const { url } = await api<{ url: string }>('/uploads', 'POST', form);
      setImages((list) => [...list, url]);
    });

  const update = (i: number, k: keyof Row, v: string) => setRows((list) => list.map((r, n) => (n === i ? { ...r, [k]: v } : r)));

  const save = () =>
    run(async () => {
      await api(id ? `/products/${id}` : '/products', id ? 'PUT' : 'POST', {
        title, description, categoryId, images,
        price: Number(price),
        oldPrice: oldPrice ? Number(oldPrice) : null,
        variants: rows.map((r) => ({ size: r.size, color: r.color, stock: Number(r.stock) })),
      });
      router.back();
    });

  return (
    <Screen>
      <Input placeholder="Nom de l’article" value={title} onChangeText={setTitle} />
      <Input placeholder="Description" multiline value={description} onChangeText={setDescription} />
      <Input placeholder="Prix (FCFA)" keyboardType="number-pad" value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} />
      <Input placeholder="Ancien prix (promo, facultatif)" keyboardType="number-pad" value={oldPrice} onChangeText={(v) => setOldPrice(v.replace(/\D/g, ''))} />
      <Text style={s.h2}>Catégorie</Text>
      <View style={s.row}>{categories.data?.map((c) => <Chip key={c.id} label={c.name} active={categoryId === c.id} onPress={() => setCategoryId(c.id)} />)}</View>
      <Text style={s.h2}>Photos</Text>
      <Text style={[s.muted, { fontSize: 12 }]}>Pour mieux vendre : fond clair, bonne lumière, article entier.</Text>
      <View style={s.row}>{images.map((uri) => <Photo key={uri} uri={uri} style={{ width: 80, height: 100, borderRadius: 8 }} />)}</View>
      <View style={s.row}>
        <Button title="Ajouter une photo" variant="outline" disabled={busy || images.length >= 8} onPress={addImage} />
        {!!images.length && <Button title="Retirer la dernière" variant="outline" onPress={() => setImages(images.slice(0, -1))} />}
      </View>
      <Text style={s.h2}>Tailles, couleurs et stock</Text>
      {rows.map((r, i) => (
        <View key={i} style={s.row}>
          <Input style={{ width: 90 }} placeholder="Taille" value={r.size} onChangeText={(v) => update(i, 'size', v)} />
          <Input style={{ width: 120 }} placeholder="Couleur" value={r.color} onChangeText={(v) => update(i, 'color', v)} />
          <Input style={{ width: 70 }} placeholder="Stock" keyboardType="number-pad" value={r.stock} onChangeText={(v) => update(i, 'stock', v.replace(/\D/g, ''))} />
          {rows.length > 1 && <Button title="✕" variant="outline" onPress={() => setRows(rows.filter((_, n) => n !== i))} />}
        </View>
      ))}
      <Button title="+ Variante" variant="outline" onPress={() => setRows([...rows, { size: '', color: '', stock: '1' }])} />
      <Button title="Enregistrer" disabled={busy || !loaded || !categoryId || !price || !title} onPress={save} />
    </Screen>
  );
}
export default () => <RequireUser><Edit /></RequireUser>;
