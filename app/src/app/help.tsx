import { View } from 'react-native';
import { useTheme } from '../theme';
import { Screen, Text } from '../ui';

const FAQ = [
  ['Comment payer ?', 'Par MTN Mobile Money. Après « Payer », confirmez sur votre téléphone.'],
  ['Comment recevoir mon colis ?', 'Donnez le code à 6 chiffres au livreur seulement quand vous avez le colis en main.'],
  ['Puis-je annuler ?', 'Oui, tant que la commande n’est pas payée.'],
  ['Combien coûte la livraison ?', 'Un frais de livraison par vendeur, affiché avant de payer.'],
];

export default function Help() {
  const { s } = useTheme();
  return (
    <Screen>
      {FAQ.map(([question, answer]) => (
        <View key={question} style={s.card}>
          <Text style={s.h2}>{question}</Text>
          <Text style={s.muted}>{answer}</Text>
        </View>
      ))}
    </Screen>
  );
}
