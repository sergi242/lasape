import { useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../api';
import { useSession } from '../session';
import { Button, Input, notify, RequireUser, s, Screen, useAction } from '../ui';

function Settings() {
  const { user, reload } = useSession();
  const [name, setName] = useState(user?.name ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const { busy, run } = useAction();
  return (
    <Screen>
      <View style={s.card}>
        <Text style={s.h2}>Mon profil</Text>
        <Input icon="person-outline" placeholder="Nom" value={name} onChangeText={setName} />
        <Input icon="location-outline" placeholder="Adresse (livraison ou collecte)" value={address} onChangeText={setAddress} />
        <Button title="Enregistrer" disabled={busy} onPress={() => run(async () => {
          await api('/me', 'PUT', { name, address: address.trim() || undefined });
          await reload();
          notify('Profil enregistré');
        })} />
      </View>
      <View style={s.card}>
        <Text style={s.h2}>Mot de passe</Text>
        <Input placeholder="Mot de passe actuel" secureTextEntry value={current} onChangeText={setCurrent} />
        <Input placeholder="Nouveau mot de passe (8 caractères min.)" secureTextEntry value={password} onChangeText={setPassword} />
        <Button title="Changer le mot de passe" variant="outline" disabled={busy || !current || password.length < 8} onPress={() => run(async () => {
          await api('/me/password', 'PUT', { current, password });
          setCurrent('');
          setPassword('');
          notify('Mot de passe changé');
        })} />
      </View>
    </Screen>
  );
}
export default () => <RequireUser><Settings /></RequireUser>;
