export interface Product {
  id: string;
  name: string;
  price: number;
  category:
    | 'Burgers'
    | 'Pizzas'
    | 'pizza pie'
    | 'pasta'
    | 'Sandwich'
    | 'platters'
    | 'spin roll'
    | 'Dizaster'
    | 'warps'
    | 'fries'
    | 'Adds on'
    | 'stuffer pizza'
    | 'fired items'
    | 'shawarma'
    | 'paratha'
    | 'Drinks'
    | 'Desserts';
  image: string;
  outOfStock?: boolean;
}

export interface Deal {
  id: string;
  name: string;
  price: number;
  description: string;
  image: string;
  outOfStock?: boolean;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  isDeal?: boolean;
  note?: string;
}

export type OrderType = 'Dine-in' | 'Takeaway' | 'Delivery';
export type PaymentMethod = 'Cash' | 'Card';

export interface Order {
  id: string;
  timestamp: number;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  tableNumber?: string;
  customerPhone?: string;
  customerName?: string;
}

export enum ViewMode {
  POS = 'POS',
  INVENTORY = 'INVENTORY',
  HISTORY = 'HISTORY',
  DEALS = 'DEALS',
}