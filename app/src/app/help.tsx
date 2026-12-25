import { roleOf } from '../roles';
import { useSession } from '../session';
import type { Role } from '../types';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { Screen, Text } from '../ui';

const FAQ: Record<Role, [string, string][]> = {
  buyer: [
    ['Comment payer ?', 'Par MTN Mobile Money. Après « Payer », confirmez sur votre téléphone.'],
    ['Comment recevoir mon colis ?', 'Donnez le code à 6 chiffres au livreur seulement quand vous avez le colis en main.'],
    ['Puis-je annuler ?', 'Oui, tant que la commande n’est pas payée.'],
    ['Combien coûte la livraison ?', 'Un frais de livraison par vendeur, affiché avant de payer.'],
  ],
  seller: [
    ['Comment ajouter un article ?', 'Onglet « Articles », puis « Ajouter un article » : photos, catégorie, prix, tailles et stock.'],
    ['Que faire quand une commande arrive ?', 'Préparez le colis, puis touchez « Colis prêt » pour appeler un livreur.'],
    ['Comment sont calculés mes gains ?', 'Le total de vos ventes payées, moins la commission de la plateforme.'],
  ],
  courier: [
    ['Quand puis-je livrer ?', 'Dès que l’administrateur a validé votre compte.'],
    ['Comment terminer une course ?', 'Demandez au client son code à 6 chiffres et saisissez-le.'],
  ],
  admin: [['Valider un livreur', 'Vérifiez son identité avant de toucher « Valider ».']],
};

export default function Help() {
  const { user } = useSession();
  const { s } = useTheme();
  return (
    <Screen>
      {FAQ[roleOf(user)].map(([question, answer]) => (
        <View key={question} style={s.card}>
          <Text style={s.h2}>{question}</Text>
          <Text style={s.muted}>{answer}</Text>
        </View>
      ))}
    </Screen>
  );
}
