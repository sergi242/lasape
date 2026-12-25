import Admin from '../../home/Admin';
import Buyer from '../../home/Buyer';
import Courier from '../../home/Courier';
import Seller from '../../home/Seller';
import { roleOf } from '../../roles';
import { useSession } from '../../session';

// « / » est l'accueil de tous les rôles : chacun voit le sien.
const HOMES = { buyer: Buyer, seller: Seller, courier: Courier, admin: Admin };

export default function Home() {
  const Screen = HOMES[roleOf(useSession().user)];
  return <Screen />;
}
