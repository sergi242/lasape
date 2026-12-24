import { api } from '../../api';
import { ProductGrid } from '../../ProductGrid';
import { useSession } from '../../session';
import { Loading, RequireUser, useLoad } from '../../ui';
import type { Product } from '../../types';

function List() {
  const { favorites } = useSession();
  const { data, error } = useLoad(() => api<Product[]>('/favorites'));
  if (!data) return <Loading error={error} />;
  return <ProductGrid products={data.filter((p) => favorites.includes(p.id))} empty="Touchez le cœur d’un article pour le retrouver ici." />;
}
export default () => <RequireUser><List /></RequireUser>;
