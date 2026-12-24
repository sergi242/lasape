import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSession } from '../../session';
import { Button, colors, Icon, IconName, NavyHeader, RequireUser, s, useAction } from '../../ui';
import type { Role } from '../../types';

const ROLE_NAMES: Record<Role, string> = { buyer: 'Client', seller: 'Vendeur', courier: 'Livreur', admin: 'Administrateur' };

function Item({ icon, title, badge, onPress }: { icon: IconName; title: string; badge?: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} style={[s.between, { paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }]} onPress={onPress}>
      <View style={[s.row, { gap: 14 }]}>
        <Icon name={icon} color={colors.accent} />
        <Text style={{ fontSize: 15, fontWeight: '600' }}>{title}</Text>
      </View>
      <View style={s.row}>
        {!!badge && <Text style={[s.count, { position: 'relative', top: 0, right: 0 }]}>{badge}</Text>}
        <Icon name="chevron-forward" size={16} color={colors.muted} />
      </View>
    </Pressable>
  );
}

function Account() {
  const { user, signOut, reload, unread } = useSession();
  const { run } = useAction();
  if (!user) return null;
  return (
    <ScrollView style={{ backgroundColor: '#fff' }}>
      <NavyHeader>
        <Pressable accessibilityLabel="Paramètres" style={{ alignSelf: 'flex-end' }} onPress={() => router.push('/settings')}>
          <Icon name="settings-sharp" color="#fff" />
        </Pressable>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 36, fontWeight: '900', color: colors.accent }}>{user.name[0]?.toUpperCase()}</Text>
          </View>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{user.name}</Text>
          <Text style={{ color: '#cfd8f5' }}>{user.phone}</Text>
          <Text style={{ backgroundColor: colors.yellow, color: colors.navy, fontWeight: '800', fontSize: 12, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' }}>
            ★ {ROLE_NAMES[user.role]} La Sape
          </Text>
        </View>
      </NavyHeader>
      <View style={{ padding: 16, width: '100%', maxWidth: 720, alignSelf: 'center', gap: 4 }}>
        {user.role === 'seller' && <Item icon="storefront-outline" title="Ma boutique" onPress={() => router.push('/seller')} />}
        {user.role === 'courier' && user.approved && <Item icon="bicycle-outline" title="Mes livraisons" onPress={() => router.push('/courier')} />}
        {user.role === 'courier' && !user.approved && (
          <View style={[s.card, { marginBottom: 8 }]}>
            <Text>Compte livreur en attente de validation.</Text>
            <Button title="Actualiser" variant="outline" onPress={() => run(reload)} />
          </View>
        )}
        {user.role === 'admin' && <Item icon="shield-checkmark-outline" title="Valider les livreurs" onPress={() => router.push('/admin')} />}
        <Item icon="clipboard-outline" title="Mes commandes" onPress={() => router.push('/orders')} />
        <Item icon="heart-outline" title="Favoris" onPress={() => router.push('/favorites')} />
        <Item icon="notifications-outline" title="Notifications" badge={unread} onPress={() => router.push('/notifications')} />
        <Item icon="settings-outline" title="Paramètres" onPress={() => router.push('/settings')} />
        <Item icon="help-circle-outline" title="Aide" onPress={() => router.push('/help')} />
        <Item icon="information-circle-outline" title="À propos de La Sape" onPress={() => router.push('/about')} />
        <View style={{ paddingTop: 16 }}><Button title="Se déconnecter" variant="outline" onPress={() => run(signOut)} /></View>
      </View>
    </ScrollView>
  );
}
export default () => <RequireUser><Account /></RequireUser>;
