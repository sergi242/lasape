export type Role = 'buyer' | 'seller' | 'courier' | 'admin';
export type User = { id: number; name: string; phone: string; role: Role; approved: boolean; address: string | null };
export type Category = { id: number; name: string; image: string | null };
export type Notification = { id: number; message: string; order_id: number | null; read: boolean; created_at: string };
export type Product = {
  id: number; title: string; price: number; old_price: number | null; images: string[]; category_id: number; seller_id: number;
  seller_name: string; rating: number; review_count: number; stock: number;
};
export type Variant = { id: number; size: string; color: string; stock: number };
export type ProductDetail = Product & {
  description: string; variants: Variant[];
  reviews: { name: string; rating: number; comment: string }[];
};
export type CartItem = {
  variant_id: number; quantity: number; size: string; color: string; stock: number;
  product_id: number; title: string; price: number; images: string[]; seller_id: number;
};
export type Order = { id: number; status: string; address: string; items_total: number; delivery_total: number; created_at: string; paid_at: string | null };
export type OrderDetail = Order & {
  items: { product_id: number; title: string; size: string; color: string; unit_price: number; quantity: number }[];
  payment: { status: string; phone: string } | null;
  deliveries: {
    id: number; status: string; code: string; seller_name: string; courier_name: string | null; courier_phone: string | null;
    ready_at: string | null; assigned_at: string | null; picked_up_at: string | null; delivered_at: string | null;
  }[];
};
export type Delivery = {
  id: number; order_id: number; status: string; fee: number; seller_name: string; seller_phone?: string;
  pickup_address: string | null; buyer_name?: string; buyer_phone?: string; dropoff_address?: string;
  courier_name?: string | null; courier_phone?: string | null;
  items: { title: string; size: string; color: string; quantity: number }[];
};
