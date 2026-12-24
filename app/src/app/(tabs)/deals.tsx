import { api } from '../../api';
import { ProductGrid } from '../../ProductGrid';
import { Loading, useLoad } from '../../ui';
import type { Product } from '../../types';

export default function Deals() {
  const { data, error } = useLoad(() => api<Product[]>('/products?deals=1'));
  return data ? <ProductGrid products={data} empty="Aucune promo pour le moment." /> : <Loading error={error} />;
}
