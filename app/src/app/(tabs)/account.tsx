import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../../session';
import { useTheme } from '../../theme';
import { Button, Icon, IconName, RequireUser, useAction, WaxStrip, Text } from '../../ui';
import type { Role } from '../../types';

const ROLE_NAMES: Record<Role, string> = { buyer: 'Client', seller: 'Vendeur', courier: 'Livreur', admin: 'Administrateur' };

function Item({ icon, title, badge, onPress }: { icon: IconName; title: string; badge?: number; onPress: () => void }) {
  const { colors, s } = useTheme();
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
  const { colors, s } = useTheme();
  const { user, signOut, reload, unread } = useSession();
  const { run } = useAction();
  const insets = useSafeAreaInsets();
  if (!user) return null;
  return (
    <ScrollView style={{ backgroundColor: colors.bg }}>
      <View style={{ alignItems: 'center', gap: 4, paddingTop: insets.top + 24, paddingBottom: 18 }}>
        <View style={{ width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: colors.yellow, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={[s.h1, { color: colors.accent, fontSize: 34, lineHeight: 44 }]}>{user.name[0]?.toUpperCase()}</Text>
        </View>
        <Text style={s.h2}>{user.name}</Text>
        <Text style={[s.muted, { fontSize: 12 }]}>{user.phone} · {ROLE_NAMES[user.role]}</Text>
      </View>
      <WaxStrip />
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
        <Item icon="pricetag-outline" title="Promos" onPress={() => router.push('/deals')} />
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
