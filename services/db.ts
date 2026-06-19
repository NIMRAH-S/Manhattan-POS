import { Order, Product, Deal } from '../types';
import { INITIAL_PRODUCTS } from '../constants';

const ORDERS_KEY = 'manhattan_pos_orders';
const PRODUCTS_KEY = 'manhattan_pos_products';
const DEALS_KEY = 'manhattan_pos_deals';

// ─── Orders ──────────────────────────────────────────────────────────────────

export const getOrders = (): Order[] => {
  const data = localStorage.getItem(ORDERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveOrder = (order: Order): void => {
  const existing = getOrders();
  localStorage.setItem(ORDERS_KEY, JSON.stringify([order, ...existing]));
};

export const deleteOrder = (orderId: string): void => {
  const updated = getOrders().filter(o => o.id !== orderId);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
};

export const clearAllOrders = (): void => {
  localStorage.removeItem(ORDERS_KEY);
};

// ─── Products ─────────────────────────────────────────────────────────────────

export const getProducts = (): Product[] => {
  const data = localStorage.getItem(PRODUCTS_KEY);
  if (!data) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(INITIAL_PRODUCTS));
    return INITIAL_PRODUCTS;
  }
  return JSON.parse(data);
};

export const saveProducts = (products: Product[]): void => {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
};

export const deleteProduct = (productId: string): void => {
  const updated = getProducts().filter(p => p.id !== productId);
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(updated));
};

// ─── Deals ────────────────────────────────────────────────────────────────────

export const getDeals = (): Deal[] => {
  const data = localStorage.getItem(DEALS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveDeals = (deals: Deal[]): void => {
  localStorage.setItem(DEALS_KEY, JSON.stringify(deals));
};

export const deleteDeal = (dealId: string): void => {
  const updated = getDeals().filter(d => d.id !== dealId);
  localStorage.setItem(DEALS_KEY, JSON.stringify(updated));
};