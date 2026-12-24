import { api } from '../../api';
import { ProductGrid } from '../../ProductGrid';
import { Loading, RequireUser, useLoad } from '../../ui';
import type { Product } from '../../types';

function List() {
  const { data, error } = useLoad(() => api<Product[]>('/favorites'));
  return data ? <ProductGrid products={data} /> : <Loading error={error} />;
}
export default () => <RequireUser><List /></RequireUser>;
