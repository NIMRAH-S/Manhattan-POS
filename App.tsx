import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutGrid,
  History,
  Package,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Search,
  CheckCircle2,
  X,
  Tag,
  Edit2,
  MessageCircle,
  Download,
  TrendingUp,
  Utensils,
  ShoppingBag,
  Bike,
  CreditCard,
  Banknote,
  Percent,
  StickyNote,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  ChevronDown,
} from 'lucide-react';
import { Product, CartItem, Order, ViewMode, Deal, OrderType, PaymentMethod } from './types';
import { TAX_RATE, INITIAL_PRODUCTS } from './constants';
import * as db from './services/db';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatPhone = (phone: string): string => {
  // Normalise to international format for wa.me (strip spaces, dashes, leading 0)
  let p = phone.replace(/[\s\-().]/g, '');
  if (p.startsWith('0')) p = '92' + p.slice(1);
  if (!p.startsWith('+')) p = p.startsWith('92') ? p : '92' + p;
  return p.replace(/^\+/, '');
};

const buildWhatsAppLink = (phone: string, order: Order): string => {
  const lines = [
    `*Manhattan Fast Food* 🍔`,
    `Assalam o Alaikum! Your order has been confirmed.`,
    ``,
    `*Order:* #${order.id}`,
    `*Type:* ${order.orderType}`,
    order.tableNumber ? `*Table:* ${order.tableNumber}` : '',
    ``,
    ...order.items.map(i => `• ${i.quantity}x ${i.name}  —  Rs. ${(i.price * i.quantity).toFixed(0)}`),
    ``,
    order.discount > 0 ? `Discount: -Rs. ${order.discount.toFixed(0)}` : '',
    `*Total: Rs. ${order.total.toFixed(0)}*`,
    `*Payment:* ${order.paymentMethod}`,
    ``,
    `Shukriya for visiting Manhattan! 🙏`,
    `Follow us: @ManhattanPK`,
  ].filter(l => l !== undefined && l !== null);

  const msg = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${formatPhone(phone)}?text=${msg}`;
};

const exportOrdersCSV = (orders: Order[]): void => {
  const header = 'Order ID,Date,Time,Type,Table,Payment,Items,Subtotal,Discount,Tax,Total,Phone';
  const rows = orders.map(o => [
    o.id,
    new Date(o.timestamp).toLocaleDateString(),
    new Date(o.timestamp).toLocaleTimeString(),
    o.orderType,
    o.tableNumber || '',
    o.paymentMethod,
    `"${o.items.map(i => `${i.quantity}x ${i.name}`).join('; ')}"`,
    o.subtotal.toFixed(0),
    o.discount.toFixed(0),
    o.tax.toFixed(0),
    o.total.toFixed(0),
    o.customerPhone || '',
  ].join(','));
  const csv = [header, ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `manhattan-orders-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

// ─── App ──────────────────────────────────────────────────────────────────────

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.POS);
  const [products, setProducts] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [pastOrders, setPastOrders] = useState<Order[]>([]);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  // Checkout form state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>('Dine-in');
  const [tableNumber, setTableNumber] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountValue, setDiscountValue] = useState('');

  // Note editing
  const [noteItemId, setNoteItemId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  // Inventory / Deals modals
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);

  // History filter
  const [historyFilter, setHistoryFilter] = useState<'today' | 'week' | 'all'>('today');

  useEffect(() => {
    setProducts(db.getProducts());
    setDeals(db.getDeals());
    setPastOrders(db.getOrders());
  }, []);

  const categories = [
    'All', 'Burgers', 'Pizzas', 'pizza pie', 'pasta', 'Sandwich',
    'platters', 'spin roll', 'Dizaster', 'warps', 'fries',
    'Adds on', 'stuffer pizza', 'fired items', 'shawarma',
    'paratha', 'Drinks', 'Desserts', 'Deals',
  ];

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (selectedCategory === 'Deals') {
      return deals.filter(d => d.name.toLowerCase().includes(q));
    }
    const matched = products.filter(p =>
      (selectedCategory === 'All' || p.category === selectedCategory) &&
      p.name.toLowerCase().includes(q)
    );
    if (selectedCategory === 'All') {
      return [...matched, ...deals.map(d => ({ ...d, category: 'Deals' as any }))];
    }
    return matched;
  }, [products, deals, selectedCategory, searchQuery]);

  // ─── Cart ops ───────────────────────────────────────────────────────────────

  const addToCart = (item: Product | Deal) => {
    if ((item as any).outOfStock) return;
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { id: item.id, name: item.name, price: item.price, image: item.image, quantity: 1, isDeal: 'description' in item }];
    });
  };

  const removeFromCart = (itemId: string) => setCart(prev => prev.filter(i => i.id !== itemId));

  const updateQuantity = (itemId: string, delta: number) => {
    setCart(prev => prev.map(i => i.id === itemId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i));
  };

  const saveNote = () => {
    if (!noteItemId) return;
    setCart(prev => prev.map(i => i.id === noteItemId ? { ...i, note: noteText.trim() || undefined } : i));
    setNoteItemId(null);
    setNoteText('');
  };

  // ─── Totals ─────────────────────────────────────────────────────────────────

  const subtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const discountAmount = useMemo(() => {
    const v = parseFloat(discountValue) || 0;
    if (discountType === 'percent') return Math.min(subtotal, (subtotal * v) / 100);
    return Math.min(subtotal, v);
  }, [subtotal, discountValue, discountType]);
  const tax = (subtotal - discountAmount) * TAX_RATE;
  const total = subtotal - discountAmount + tax;

  // ─── Checkout ───────────────────────────────────────────────────────────────

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const newOrder: Order = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      timestamp: Date.now(),
      items: [...cart],
      subtotal,
      discount: discountAmount,
      tax,
      total,
      orderType,
      paymentMethod,
      tableNumber: orderType === 'Dine-in' && tableNumber ? tableNumber : undefined,
      customerPhone: customerPhone || undefined,
      customerName: customerName || undefined,
    };
    db.saveOrder(newOrder);
    setPastOrders(prev => [newOrder, ...prev]);
    setReceiptOrder(newOrder);
    setCart([]);
    setCustomerPhone('');
    setCustomerName('');
    setTableNumber('');
    setDiscountValue('');
    setIsCheckoutOpen(false);
  };

  const handleDeleteOrder = (orderId: string) => {
    if (!window.confirm('Permanently remove this order?')) return;
    db.deleteOrder(orderId);
    setPastOrders(prev => prev.filter(o => o.id !== orderId));
  };

  const handlePrint = () => window.print();

  // ─── Product CRUD ───────────────────────────────────────────────────────────

  const handleSaveProduct = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const p: Product = {
      id: editingProduct?.id || `PROD-${Date.now()}`,
      name: fd.get('name') as string,
      price: parseFloat(fd.get('price') as string),
      category: fd.get('category') as any,
      image: (fd.get('image') as string) || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&h=300',
      outOfStock: editingProduct?.outOfStock ?? false,
    };
    const updated = editingProduct ? products.map(x => x.id === editingProduct.id ? p : x) : [...products, p];
    setProducts(updated);
    db.saveProducts(updated);
    setIsProductModalOpen(false);
    setEditingProduct(null);
  };

  const handleDeleteProduct = (id: string) => {
    if (!window.confirm('Permanently remove this item?')) return;
    const updated = products.filter(p => p.id !== id);
    setProducts(updated);
    db.saveProducts(updated);
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const toggleProductStock = (id: string) => {
    const updated = products.map(p => p.id === id ? { ...p, outOfStock: !p.outOfStock } : p);
    setProducts(updated);
    db.saveProducts(updated);
  };

  // ─── Deal CRUD ──────────────────────────────────────────────────────────────

  const handleSaveDeal = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const d: Deal = {
      id: editingDeal?.id || `DEAL-${Date.now()}`,
      name: fd.get('name') as string,
      price: parseFloat(fd.get('price') as string),
      description: fd.get('description') as string,
      image: (fd.get('image') as string) || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&h=300',
      outOfStock: editingDeal?.outOfStock ?? false,
    };
    const updated = editingDeal ? deals.map(x => x.id === editingDeal.id ? d : x) : [...deals, d];
    setDeals(updated);
    db.saveDeals(updated);
    setIsDealModalOpen(false);
    setEditingDeal(null);
  };

  const handleDeleteDeal = (id: string) => {
    if (!window.confirm('Remove this deal?')) return;
    const updated = deals.filter(d => d.id !== id);
    setDeals(updated);
    db.saveDeals(updated);
    setCart(prev => prev.filter(i => i.id !== id));
  };

  // ─── History stats ───────────────────────────────────────────────────────────

  const now = Date.now();
  const filteredOrders = useMemo(() => {
    if (historyFilter === 'today') {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      return pastOrders.filter(o => o.timestamp >= start.getTime());
    }
    if (historyFilter === 'week') {
      return pastOrders.filter(o => o.timestamp >= now - 7 * 24 * 60 * 60 * 1000);
    }
    return pastOrders;
  }, [pastOrders, historyFilter, now]);

  const stats = useMemo(() => {
    const revenue = filteredOrders.reduce((a, o) => a + o.total, 0);
    const itemCounts: Record<string, number> = {};
    filteredOrders.forEach(o => o.items.forEach(i => { itemCounts[i.name] = (itemCounts[i.name] || 0) + i.quantity; }));
    const topItem = Object.entries(itemCounts).sort((a, b) => b[1] - a[1])[0];
    return { revenue, count: filteredOrders.length, topItem };
  }, [filteredOrders]);

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen w-full bg-slate-100 overflow-hidden">

      {/* ── Sidebar ── */}
      <nav className="w-16 lg:w-60 bg-slate-900 flex flex-col items-center lg:items-start py-6 text-white shrink-0">
        <div className="px-4 mb-8 flex items-center gap-3">
          <div className="bg-red-600 p-2 rounded-lg shrink-0">
            <LayoutGrid size={20} />
          </div>
          <h1 className="hidden lg:block text-lg font-bold tracking-tight uppercase leading-tight">Manhattan<br /><span className="text-red-400 text-xs font-medium tracking-widest">FAST FOOD</span></h1>
        </div>
        <div className="w-full space-y-1 px-2">
          <NavButton active={currentView === ViewMode.POS} icon={<LayoutGrid size={18} />} label="POS Terminal" onClick={() => setCurrentView(ViewMode.POS)} />
          <NavButton active={currentView === ViewMode.DEALS} icon={<Tag size={18} />} label="Deals & Bundles" onClick={() => setCurrentView(ViewMode.DEALS)} />
          <NavButton active={currentView === ViewMode.HISTORY} icon={<History size={18} />} label="Order History" onClick={() => setCurrentView(ViewMode.HISTORY)} />
          <NavButton active={currentView === ViewMode.INVENTORY} icon={<Package size={18} />} label="Inventory" onClick={() => setCurrentView(ViewMode.INVENTORY)} />
        </div>
        <div className="mt-auto px-4 py-4 border-t border-slate-800 w-full text-xs text-slate-500 hidden lg:block">
          &copy; {new Date().getFullYear()} Manhattan Fast Food (PK)
        </div>
      </nav>

      {/* ── Main ── */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* POS */}
        {currentView === ViewMode.POS && (
          <div className="flex-1 flex h-full overflow-hidden">

            {/* Menu grid */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-4 border-b border-gray-200 bg-white flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    placeholder="Search menu..."
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto shrink-0 pb-1">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${selectedCategory === cat ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {filteredItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2">
                    <Search size={40} className="opacity-30" />
                    <p className="text-sm">No items found</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {filteredItems.map(item => (
                      <ItemCard key={item.id} item={item} onAdd={() => addToCart(item)} />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Cart */}
            <div className="w-80 lg:w-96 bg-white border-l border-gray-200 flex flex-col shadow-xl print-hidden shrink-0">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                <h2 className="font-bold flex items-center gap-2 text-slate-800">
                  <ShoppingCart size={18} className="text-red-600" />
                  Current Order
                  {cart.length > 0 && <span className="bg-red-600 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">{cart.length}</span>}
                </h2>
                {cart.length > 0 && (
                  <button onClick={() => setCart([])} className="text-xs text-gray-400 hover:text-red-500 transition-colors">Clear all</button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-300 gap-3">
                    <ShoppingCart size={44} />
                    <p className="text-sm">Add items to start an order</p>
                  </div>
                ) : (
                  cart.map(item => (
                    <CartItemRow
                      key={item.id}
                      item={item}
                      onUpdateQty={updateQuantity}
                      onRemove={removeFromCart}
                      onAddNote={() => { setNoteItemId(item.id); setNoteText(item.note || ''); }}
                    />
                  ))
                )}
              </div>

              <div className="p-4 border-t border-gray-100 bg-slate-50 space-y-3">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal</span><span>Rs. {subtotal.toFixed(0)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-600 font-medium">
                    <span>Discount</span><span>− Rs. {discountAmount.toFixed(0)}</span>
                  </div>
                )}
                {TAX_RATE > 0 && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>GST ({TAX_RATE * 100}%)</span><span>Rs. {tax.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg pt-1 border-t border-gray-200 text-slate-900">
                  <span>Total</span><span>Rs. {total.toFixed(0)}</span>
                </div>
                <button
                  disabled={cart.length === 0}
                  onClick={() => setIsCheckoutOpen(true)}
                  className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-100"
                >
                  <Receipt size={18} /> Checkout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deals */}
        {currentView === ViewMode.DEALS && (
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Deals & Bundles</h2>
              <button
                onClick={() => { setEditingDeal(null); setIsDealModalOpen(true); }}
                className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-xl font-semibold hover:bg-red-700 transition-colors text-sm"
              >
                <Plus size={16} /> New Deal
              </button>
            </div>
            {deals.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-2">
                <Tag size={40} className="opacity-30" />
                <p>No deals yet. Create your first bundle!</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {deals.map(deal => (
                  <div key={deal.id} className={`bg-white rounded-2xl border overflow-hidden flex flex-col relative transition-all ${deal.outOfStock ? 'opacity-60 border-gray-200' : 'border-red-200 hover:shadow-lg'}`}>
                    {deal.outOfStock && <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center"><span className="bg-gray-800 text-white text-xs font-bold px-3 py-1 rounded-full">Out of Stock</span></div>}
                    <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded uppercase z-20 shadow-sm">Deal</div>
                    <div className="absolute top-2 right-2 flex gap-1 z-20">
                      <button onClick={() => { setEditingDeal(deal); setIsDealModalOpen(true); }} className="bg-white/90 p-1.5 rounded-lg text-gray-500 hover:text-blue-600 transition-colors shadow-sm"><Edit2 size={13} /></button>
                      <button onClick={() => handleDeleteDeal(deal.id)} className="bg-white/90 p-1.5 rounded-lg text-gray-500 hover:text-red-600 transition-colors shadow-sm"><Trash2 size={13} /></button>
                    </div>
                    <div className="h-36 overflow-hidden">
                      <img src={deal.image} alt={deal.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm mb-1">{deal.name}</h4>
                        <p className="text-[11px] text-gray-500 italic mb-3 line-clamp-2">{deal.description}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-red-600">Rs. {deal.price.toFixed(0)}</span>
                        <button onClick={() => addToCart(deal)} disabled={deal.outOfStock} className="px-3 py-1.5 bg-slate-900 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1">
                          <Plus size={12} /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Inventory */}
        {currentView === ViewMode.INVENTORY && (
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Menu Inventory</h2>
              <button
                onClick={() => { setEditingProduct(null); setIsProductModalOpen(true); }}
                className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl font-semibold hover:bg-slate-700 transition-colors text-sm"
              >
                <Plus size={16} /> Add Item
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold border-b border-gray-100">
                  <tr>
                    <th className="px-5 py-3 text-left">Item</th>
                    <th className="px-5 py-3 text-left">Category</th>
                    <th className="px-5 py-3 text-left">Price</th>
                    <th className="px-5 py-3 text-center">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 font-medium flex items-center gap-3">
                        <img src={p.image} className="w-9 h-9 rounded-lg object-cover shadow-sm shrink-0" alt={p.name} />
                        <span className={p.outOfStock ? 'text-gray-400 line-through' : ''}>{p.name}</span>
                      </td>
                      <td className="px-5 py-3 text-gray-500 text-xs">{p.category}</td>
                      <td className="px-5 py-3 font-mono font-semibold">Rs. {p.price.toFixed(0)}</td>
                      <td className="px-5 py-3 text-center">
                        <button
                          onClick={() => toggleProductStock(p.id)}
                          className={`flex items-center gap-1 mx-auto text-xs font-semibold px-2 py-1 rounded-full transition-colors ${p.outOfStock ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
                        >
                          {p.outOfStock ? <><ToggleLeft size={14} /> Out</> : <><ToggleRight size={14} /> In Stock</>}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button onClick={() => { setEditingProduct(p); setIsProductModalOpen(true); }} className="text-blue-500 hover:text-blue-700 mr-3 font-medium px-2 py-1 hover:bg-blue-50 rounded text-xs transition-colors">Edit</button>
                        <button onClick={() => handleDeleteProduct(p.id)} className="text-red-500 hover:text-red-700 font-medium px-2 py-1 hover:bg-red-50 rounded text-xs transition-colors">Delete</button>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-10 text-center text-gray-400 italic">No items in inventory.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* History */}
        {currentView === ViewMode.HISTORY && (
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-3">
              <h2 className="text-2xl font-bold">Order History</h2>
              <div className="flex items-center gap-2">
                <div className="flex bg-white border border-gray-200 rounded-xl overflow-hidden text-sm">
                  {(['today', 'week', 'all'] as const).map(f => (
                    <button key={f} onClick={() => setHistoryFilter(f)} className={`px-3 py-1.5 font-medium capitalize transition-colors ${historyFilter === f ? 'bg-slate-900 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>{f === 'today' ? 'Today' : f === 'week' ? 'This Week' : 'All Time'}</button>
                  ))}
                </div>
                <button onClick={() => exportOrdersCSV(filteredOrders)} className="flex items-center gap-1.5 bg-white border border-gray-200 text-gray-600 hover:border-slate-400 hover:text-slate-900 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors">
                  <Download size={15} /> CSV
                </button>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-4 mb-5">
              <StatCard label="Revenue" value={`Rs. ${stats.revenue.toFixed(0)}`} icon={<TrendingUp size={18} className="text-green-600" />} color="green" />
              <StatCard label="Orders" value={String(stats.count)} icon={<Receipt size={18} className="text-blue-600" />} color="blue" />
              <StatCard label="Top Item" value={stats.topItem ? stats.topItem[0].split(' ').slice(0, 2).join(' ') : '—'} icon={<Utensils size={18} className="text-red-600" />} color="red" />
            </div>

            {filteredOrders.length === 0 ? (
              <p className="text-gray-400 italic text-center py-10">No orders in this period.</p>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map(order => (
                  <div key={order.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:border-red-200 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900">#{order.id}</span>
                          <OrderTypeBadge type={order.orderType} />
                          <PaymentBadge method={order.paymentMethod} />
                          {order.tableNumber && <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">Table {order.tableNumber}</span>}
                          <span className="text-xs text-gray-400">{new Date(order.timestamp).toLocaleString()}</span>
                        </div>
                        {order.customerName && <p className="text-xs text-gray-500 mt-1">Customer: {order.customerName}{order.customerPhone ? ` · ${order.customerPhone}` : ''}</p>}
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-base">Rs. {order.total.toFixed(0)}</span>
                        <button onClick={() => setReceiptOrder(order)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Receipt"><Receipt size={16} /></button>
                        {order.customerPhone && (
                          <a href={buildWhatsAppLink(order.customerPhone, order)} target="_blank" rel="noopener noreferrer" className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="WhatsApp"><MessageCircle size={16} /></a>
                        )}
                        <button onClick={() => handleDeleteOrder(order.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Note Modal ── */}
      {noteItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl p-6">
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2"><StickyNote size={18} className="text-amber-500" /> Item Note</h3>
            <p className="text-sm text-gray-500 mb-3">{cart.find(i => i.id === noteItemId)?.name}</p>
            <textarea
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
              rows={3}
              placeholder="e.g. No onions, extra sauce..."
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              autoFocus
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setNoteItemId(null)} className="flex-1 py-2 border rounded-xl text-sm hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={saveNote} className="flex-1 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors">Save Note</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Checkout Modal ── */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 print-hidden">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold">Checkout</h3>
              <button onClick={() => setIsCheckoutOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
            </div>

            <div className="overflow-y-auto flex-1 p-5 space-y-5">
              {/* Order Type */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">Order Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Dine-in', 'Takeaway', 'Delivery'] as OrderType[]).map(t => (
                    <button
                      key={t}
                      onClick={() => setOrderType(t)}
                      className={`py-2.5 rounded-xl text-sm font-semibold flex flex-col items-center gap-1 transition-all border-2 ${orderType === t ? 'border-red-600 bg-red-50 text-red-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                    >
                      {t === 'Dine-in' ? <Utensils size={16} /> : t === 'Takeaway' ? <ShoppingBag size={16} /> : <Bike size={16} />}
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Table number for dine-in */}
              {orderType === 'Dine-in' && (
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">Table Number</label>
                  <input
                    type="text"
                    placeholder="e.g. T-3"
                    value={tableNumber}
                    onChange={e => setTableNumber(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              )}

              {/* Customer info */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">Customer Name</label>
                  <input
                    type="text"
                    placeholder="Optional"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">WhatsApp No.</label>
                  <input
                    type="tel"
                    placeholder="03001234567"
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              {/* Discount */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">Discount</label>
                <div className="flex gap-2">
                  <div className="flex bg-gray-100 rounded-xl overflow-hidden text-xs font-semibold">
                    <button onClick={() => setDiscountType('flat')} className={`px-3 py-2 transition-colors ${discountType === 'flat' ? 'bg-slate-800 text-white' : 'text-gray-600 hover:bg-gray-200'}`}>Rs.</button>
                    <button onClick={() => setDiscountType('percent')} className={`px-3 py-2 transition-colors ${discountType === 'percent' ? 'bg-slate-800 text-white' : 'text-gray-600 hover:bg-gray-200'}`}><Percent size={13} /></button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={discountValue}
                    onChange={e => setDiscountValue(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                {discountAmount > 0 && <p className="text-xs text-green-600 mt-1 font-medium">Discount applied: − Rs. {discountAmount.toFixed(0)}</p>}
              </div>

              {/* Payment method */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Cash', 'Card'] as PaymentMethod[]).map(m => (
                    <button
                      key={m}
                      onClick={() => setPaymentMethod(m)}
                      className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all border-2 ${paymentMethod === m ? 'border-slate-800 bg-slate-800 text-white' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                    >
                      {m === 'Cash' ? <Banknote size={16} /> : <CreditCard size={16} />}
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bill summary */}
              <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>Rs. {subtotal.toFixed(0)}</span></div>
                {discountAmount > 0 && <div className="flex justify-between text-green-600 font-medium"><span>Discount</span><span>− Rs. {discountAmount.toFixed(0)}</span></div>}
                {TAX_RATE > 0 && <div className="flex justify-between text-gray-600"><span>GST</span><span>Rs. {tax.toFixed(0)}</span></div>}
                <div className="flex justify-between font-bold text-base pt-2 border-t border-gray-200"><span>Total</span><span>Rs. {total.toFixed(0)}</span></div>
              </div>
            </div>

            <div className="p-5 border-t border-gray-100 flex gap-3 bg-white">
              <button onClick={() => setIsCheckoutOpen(false)} className="flex-1 px-4 py-3 border border-gray-200 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors">Back</button>
              <button onClick={handleCheckout} className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 shadow-lg shadow-red-100 transition-all">Confirm Order</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Product Modal ── */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-bold">{editingProduct ? 'Edit Item' : 'New Menu Item'}</h3>
              <button onClick={() => setIsProductModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Item Name</label><input name="name" defaultValue={editingProduct?.name} required className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Price (Rs.)</label><input name="price" type="number" min="0" step="1" defaultValue={editingProduct?.price} required className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" /></div>
                <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Category</label>
                  <select name="category" defaultValue={editingProduct?.category} className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none bg-white">
                    {categories.filter(c => c !== 'All' && c !== 'Deals').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Image URL</label><input name="image" defaultValue={editingProduct?.image} className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" placeholder="https://..." /></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsProductModalOpen(false)} className="flex-1 py-2.5 border rounded-xl text-sm hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors">Save Item</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Deal Modal ── */}
      {isDealModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-bold">{editingDeal ? 'Edit Deal' : 'New Deal Bundle'}</h3>
              <button onClick={() => setIsDealModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveDeal} className="space-y-4">
              <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Deal Title</label><input name="name" defaultValue={editingDeal?.name} required className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" /></div>
              <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Combo Price (Rs.)</label><input name="price" type="number" min="0" step="1" defaultValue={editingDeal?.price} required className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" /></div>
              <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Description</label><textarea name="description" defaultValue={editingDeal?.description} rows={3} className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none" placeholder="What's included..." /></div>
              <div><label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1 block">Image URL</label><input name="image" defaultValue={editingDeal?.image} className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" placeholder="https://..." /></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsDealModalOpen(false)} className="flex-1 py-2.5 border rounded-xl text-sm hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 transition-colors">Save Deal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Receipt Modal ── */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div id="receipt-content" className="bg-white w-full max-w-xs rounded-xl shadow-2xl p-7 font-mono text-sm relative mx-auto my-8">
            <button onClick={() => setReceiptOrder(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 print-hidden"><X size={18} /></button>

            <div className="text-center mb-5">
              <h2 className="text-lg font-bold uppercase tracking-widest">Manhattan Fast Food</h2>
              <p className="text-xs text-gray-400 mt-0.5">Faisalabad</p>
              <p className="text-xs text-gray-400">Tel: 0311-1198099</p>
            </div>

            <div className="border-t border-b border-dashed border-gray-300 py-3 mb-4 space-y-1">
              <div className="flex justify-between text-xs"><span>Bill #</span><span>{receiptOrder.id}</span></div>
              <div className="flex justify-between text-xs"><span>Date</span><span>{new Date(receiptOrder.timestamp).toLocaleDateString()}</span></div>
              <div className="flex justify-between text-xs"><span>Time</span><span>{new Date(receiptOrder.timestamp).toLocaleTimeString()}</span></div>
              <div className="flex justify-between text-xs"><span>Type</span><span>{receiptOrder.orderType}{receiptOrder.tableNumber ? ` · Table ${receiptOrder.tableNumber}` : ''}</span></div>
              <div className="flex justify-between text-xs"><span>Payment</span><span>{receiptOrder.paymentMethod}</span></div>
              {receiptOrder.customerName && <div className="flex justify-between text-xs"><span>Customer</span><span>{receiptOrder.customerName}</span></div>}
            </div>

            <div className="space-y-2 mb-5">
              {receiptOrder.items.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between">
                    <span className="flex-1 truncate mr-2">{item.quantity}x {item.name}</span>
                    <span className="shrink-0">Rs. {(item.price * item.quantity).toFixed(0)}</span>
                  </div>
                  {item.note && <p className="text-[10px] text-gray-400 italic ml-3">↳ {item.note}</p>}
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-300 pt-3 space-y-1">
              <div className="flex justify-between text-xs"><span>Subtotal</span><span>Rs. {receiptOrder.subtotal.toFixed(0)}</span></div>
              {receiptOrder.discount > 0 && <div className="flex justify-between text-xs text-green-700 font-medium"><span>Discount</span><span>− Rs. {receiptOrder.discount.toFixed(0)}</span></div>}
              {receiptOrder.tax > 0 && <div className="flex justify-between text-xs"><span>GST ({TAX_RATE * 100}%)</span><span>Rs. {receiptOrder.tax.toFixed(0)}</span></div>}
              <div className="flex justify-between font-bold text-base pt-2 border-t border-gray-300"><span>TOTAL</span><span>Rs. {receiptOrder.total.toFixed(0)}</span></div>
            </div>

            <div className="mt-6 text-center space-y-1.5">
              <CheckCircle2 className="mx-auto text-green-500" size={28} />
              <p className="font-bold text-sm">THANK YOU FOR YOUR VISIT!</p>
              <p className="text-[10px] text-gray-400 italic">Follow us @ManhattanPK</p>
            </div>

            <div className="mt-5 flex flex-col gap-2 print-hidden">
              <button onClick={handlePrint} className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-bold text-sm hover:bg-slate-800 transition-colors">
                🖨️ Print Receipt
              </button>
              {receiptOrder.customerPhone && (
                <a
                  href={buildWhatsAppLink(receiptOrder.customerPhone, receiptOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle size={16} /> Send on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Sub-components ────────────────────────────────────────────────────────────

const NavButton: React.FC<{ active: boolean; icon: React.ReactNode; label: string; onClick: () => void }> = ({ active, icon, label, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center lg:gap-3 p-2.5 rounded-xl transition-all ${active ? 'bg-red-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
  >
    <div className="mx-auto lg:mx-0 shrink-0">{icon}</div>
    <span className="hidden lg:block text-sm font-medium">{label}</span>
  </button>
);

const ItemCard: React.FC<{ item: any; onAdd: () => void }> = ({ item, onAdd }) => {
  const isDeal = 'description' in item;
  const isOut = item.outOfStock;
  return (
    <div className={`bg-white group rounded-2xl border overflow-hidden flex flex-col relative transition-all ${isOut ? 'opacity-60 border-gray-200' : isDeal ? 'border-red-200 hover:border-red-400 hover:shadow-lg' : 'border-gray-200 hover:border-red-300 hover:shadow-lg'}`}>
      {isDeal && !isOut && <div className="absolute top-2 left-2 bg-red-600 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase z-10">Deal</div>}
      {isOut && <div className="absolute inset-0 bg-white/50 z-10 flex items-center justify-center"><span className="bg-gray-700 text-white text-xs font-bold px-3 py-1 rounded-full">Out of Stock</span></div>}
      <div className="relative h-28 sm:h-36 overflow-hidden">
        <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <div className="absolute bottom-2 right-2 bg-white/95 px-2 py-0.5 rounded-lg text-xs font-bold text-slate-900 shadow-sm">
          Rs. {item.price.toFixed(0)}
        </div>
      </div>
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <h4 className="font-bold text-slate-900 text-xs mb-0.5 line-clamp-2 leading-snug">{item.name}</h4>
          <p className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">{isDeal ? 'Bundle' : item.category}</p>
          {isDeal && item.description && <p className="text-[10px] text-gray-500 italic mt-1 line-clamp-2">{item.description}</p>}
        </div>
        <button
          onClick={onAdd}
          disabled={isOut}
          className="mt-2 w-full py-1.5 bg-slate-50 hover:bg-red-600 hover:text-white disabled:bg-gray-100 disabled:cursor-not-allowed rounded-lg text-slate-600 font-bold transition-all flex items-center justify-center gap-1 text-xs active:scale-95"
        >
          <Plus size={12} /> Add
        </button>
      </div>
    </div>
  );
};

const CartItemRow: React.FC<{
  item: CartItem;
  onUpdateQty: (id: string, d: number) => void;
  onRemove: (id: string) => void;
  onAddNote: () => void;
}> = ({ item, onUpdateQty, onRemove, onAddNote }) => (
  <div className="bg-slate-50 rounded-xl border border-gray-100 p-2.5 group">
    <div className="flex items-center gap-2.5">
      <img src={item.image} className="w-12 h-12 rounded-lg object-cover shadow-sm shrink-0" alt={item.name} />
      <div className="flex-1 min-w-0">
        <h5 className="font-bold text-xs text-slate-900 truncate">{item.name}</h5>
        <p className="text-xs text-red-600 font-bold">Rs. {(item.price * item.quantity).toFixed(0)}</p>
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center bg-white rounded-lg border border-gray-200 overflow-hidden">
            <button onClick={() => onUpdateQty(item.id, -1)} className="p-1 hover:bg-gray-100 text-gray-400 hover:text-red-600 transition-colors"><Minus size={12} /></button>
            <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
            <button onClick={() => onUpdateQty(item.id, 1)} className="p-1 hover:bg-gray-100 text-gray-400 hover:text-red-600 transition-colors"><Plus size={12} /></button>
          </div>
          <button onClick={onAddNote} className={`p-1 rounded transition-colors text-xs ${item.note ? 'text-amber-500 hover:text-amber-600' : 'text-gray-300 hover:text-amber-400'}`} title="Add note">
            <StickyNote size={13} />
          </button>
        </div>
      </div>
      <button onClick={() => onRemove(item.id)} className="p-1.5 text-gray-200 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 shrink-0">
        <X size={15} />
      </button>
    </div>
    {item.note && <p className="text-[10px] text-amber-600 italic mt-1.5 ml-14 leading-tight">📝 {item.note}</p>}
  </div>
);

const StatCard: React.FC<{ label: string; value: string; icon: React.ReactNode; color: 'green' | 'blue' | 'red' }> = ({ label, value, icon, color }) => {
  const bg = { green: 'bg-green-50', blue: 'bg-blue-50', red: 'bg-red-50' }[color];
  return (
    <div className={`${bg} rounded-2xl p-4 flex items-center gap-3`}>
      <div>{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="font-bold text-slate-900 text-sm truncate">{value}</p>
      </div>
    </div>
  );
};

const OrderTypeBadge: React.FC<{ type: OrderType }> = ({ type }) => {
  const map = { 'Dine-in': 'bg-purple-100 text-purple-700', 'Takeaway': 'bg-blue-100 text-blue-700', 'Delivery': 'bg-orange-100 text-orange-700' };
  return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${map[type]}`}>{type}</span>;
};

const PaymentBadge: React.FC<{ method: PaymentMethod }> = ({ method }) => {
  const map = { 'Cash': 'bg-green-100 text-green-700', 'Card': 'bg-slate-100 text-slate-700' };
  return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${map[method]}`}>{method}</span>;
};

export default App;