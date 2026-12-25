import { api } from './api';
import { useSession } from './session';
import { Empty, useLoad } from './ui';

export function Pending() {
  const { reload } = useSession();
  // Revérifie à chaque retour sur l'écran.
  useLoad(reload);
  return <Empty icon="time-outline" title="Votre compte livreur attend la validation de l’administrateur." action="Actualiser" onPress={reload} />;
}
