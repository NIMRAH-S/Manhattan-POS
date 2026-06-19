import { Product } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'Manhattan Classic Burger', price: 650, category: 'Burgers', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&h=300' },
  { id: '2', name: 'Cheesy Empire Pizza', price: 1450, category: 'Pizzas', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&h=300' },
  { id: '3', name: 'Central Park Fries', price: 350, category: 'fries', image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=400&h=300' },
  { id: '4', name: 'Times Square Shake', price: 450, category: 'Drinks', image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&h=300' },
  { id: '5', name: 'Broadway BBQ Wings', price: 550, category: 'fired items', image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=400&h=300' },
  { id: '6', name: 'Skyline Soda', price: 120, category: 'Drinks', image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&h=300' },
  { id: '7', name: 'Brooklyn Brownie', price: 380, category: 'Desserts', image: 'https://images.unsplash.com/photo-1464347744102-11db6282f854?auto=format&fit=crop&w=400&h=300' },
  { id: '8', name: 'Liberty Veggie Wrap', price: 590, category: 'warps', image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=400&h=300' },
];

export const TAX_RATE = 0;