import { View } from 'react-native';
import { api } from '../api';
import { useTheme } from '../theme';
import { Button, Loading, RequireUser, Screen, useAction, useLoad, Text } from '../ui';
import type { User } from '../types';

function Admin() {
  const { s } = useTheme();
  const { data, error, reload } = useLoad(() => api<User[]>('/admin/couriers'));
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  return (
    <Screen>
      {!data.length && <Text style={s.muted}>Aucun livreur inscrit.</Text>}
      {data.map((u) => (
        <View key={u.id} style={s.card}>
          <Text>{u.name} · {u.phone}</Text>
          <Button title={u.approved ? 'Suspendre' : 'Valider'} variant={u.approved ? 'outline' : 'primary'} disabled={busy} onPress={() => run(async () => {
            await api(`/admin/couriers/${u.id}`, 'PUT', { approved: !u.approved });
            await reload();
          })} />
        </View>
      ))}
    </Screen>
  );
}
export default () => <RequireUser><Admin /></RequireUser>;
