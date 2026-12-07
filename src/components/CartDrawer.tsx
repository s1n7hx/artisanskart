import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import { ShoppingBag, X, CreditCard, Truck, Sparkles, ArrowRight, Trash2, CheckCircle2 } from 'lucide-react';
import { Product, CartItem, getProductSlug } from '../types';
import { useApp } from '../context/AppContext';
import { CRAFT_EASE } from './MotionPrimitives';
import { OptimizedImage } from './OptimizedImage';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  onChangeQty: (id: number, delta: number) => void;
  onRemove: (id: number) => void;
  onProceedCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  products,
  onChangeQty,
  onRemove,
  onProceedCheckout,
}) => {
  const navigate = useNavigate();
  const { websiteSettings } = useApp();
  const currencySymbol = websiteSettings?.currencySymbol || '₹';
  const freeShippingThreshold = Number(websiteSettings?.freeShippingThreshold ?? 499);
  const standardShippingFee = Number(websiteSettings?.shippingFee ?? 49);

  const formatMoney = (n: number) => `${currencySymbol}${Math.round(n).toLocaleString('en-IN')}`;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const total = cart.reduce((sum, item) => {
    const p = products.find((prod) => prod.id === item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const amountRemainingForFreeShipping = Math.max(0, freeShippingThreshold - total);
  const freeShippingProgress =
    freeShippingThreshold > 0 ? Math.min(100, Math.round((total / freeShippingThreshold) * 100)) : 100;
  const qualifiesForFreeShipping = total >= freeShippingThreshold;
  const effectiveShipping = cart.length === 0 ? 0 : qualifiesForFreeShipping ? 0 : standardShippingFee;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <m.div
            key="cart-overlay"
            id="cartOverlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px] z-50"
          />

          {/* Drawer Panel */}
          <m.div
            key="cart-drawer"
            id="cartDrawer"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="fixed top-0 right-0 h-full w-full max-w-md bg-[#FAF9F6] z-50 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-[#e7e0d8] bg-white/85 backdrop-blur-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#C85A32]/10 text-[#C85A32] flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#1E293B] leading-tight">
                    Your Cart {itemCount > 0 && <span className="text-[#C85A32] tabular-nums">({itemCount})</span>}
                  </h3>
                  <p className="text-[11px] text-slate-500">Handcrafted directly from Indian studios</p>
                </div>
              </div>
              <m.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                aria-label="Close cart"
                className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-600" />
              </m.button>
            </div>

            {/* Free Shipping Progress Strip */}
            {cart.length > 0 && (
              <div className="px-6 py-3 bg-white border-b border-[#e7e0d8]/80 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    {qualifiesForFreeShipping ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Truck className="w-3.5 h-3.5 text-[#C85A32]" />
                    )}
                    {qualifiesForFreeShipping ? (
                      <span className="text-emerald-700">Free Pan-India Shipping Unlocked!</span>
                    ) : (
                      <span>
                        Add <strong className="text-[#C85A32] tabular-nums">{formatMoney(amountRemainingForFreeShipping)}</strong> more for Free Shipping
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">{freeShippingProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#e7e0d8] overflow-hidden">
                  <m.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: freeShippingProgress / 100 }}
                    transition={{ duration: 0.45, ease: CRAFT_EASE }}
                    className={`h-full w-full origin-left rounded-full ${
                      qualifiesForFreeShipping ? 'bg-emerald-500' : 'bg-[#C85A32]'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Items List */}
            <div id="cartItems" className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {cart.length === 0 ? (
                <m.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: CRAFT_EASE }}
                  className="text-center py-16 px-4 space-y-4"
                >
                  <div className="w-16 h-16 rounded-full bg-white border border-[#e7e0d8] flex items-center justify-center mx-auto shadow-xs">
                    <ShoppingBag className="w-7 h-7 text-slate-300" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-[#1E293B] text-base">Your craft bag is empty</p>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                      Explore small-batch pottery, hand-hooked crochet bouquets, and handmade gifts from independent artisans.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate('/marketplace');
                    }}
                    className="btn-terracotta inline-flex items-center gap-2 text-xs font-bold px-6 py-3 rounded-full cursor-pointer shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Explore Marketplace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </m.div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {cart.map((item) => {
                    const p = products.find((prod) => prod.id === item.id);
                    if (!p) return null;
                    const slug = getProductSlug(p);
                    return (
                      <m.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 12, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 40, scale: 0.94 }}
                        transition={{ duration: 0.24, ease: CRAFT_EASE }}
                        className="flex gap-3.5 bg-white rounded-2xl p-3.5 border border-[#e7e0d8] shadow-2xs hover:border-[#C85A32]/40 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(`/product/${slug}`);
                          }}
                          className="w-20 h-20 rounded-xl overflow-hidden bg-[#FAF9F6] shrink-0 cursor-pointer border border-[#f0eae1]"
                        >
                          <OptimizedImage
                            src={p.image}
                            alt={p.title}
                            optimizeWidth={160}
                            width={80}
                            height={80}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          />
                        </button>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                navigate(`/product/${slug}`);
                              }}
                              className="font-bold text-sm leading-snug text-[#1E293B] hover:text-[#C85A32] text-left line-clamp-1 cursor-pointer transition w-full"
                            >
                              {p.title}
                            </button>
                            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                              by {p.maker} · <span className="tabular-nums font-semibold text-slate-700">{formatMoney(p.price)}</span>
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-2">
                            <div className="inline-flex items-center rounded-full bg-[#FAF9F6] border border-[#e7e0d8] p-0.5">
                              <m.button
                                type="button"
                                whileTap={{ scale: 0.85 }}
                                onClick={() => onChangeQty(item.id, -1)}
                                aria-label={`Decrease quantity of ${p.title}`}
                                className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold text-slate-700 hover:bg-white cursor-pointer transition"
                              >
                                −
                              </m.button>
                              <span className="text-xs font-bold w-6 text-center tabular-nums text-[#1E293B]">
                                {item.qty}
                              </span>
                              <m.button
                                type="button"
                                whileTap={{ scale: 0.85 }}
                                onClick={() => onChangeQty(item.id, 1)}
                                aria-label={`Increase quantity of ${p.title}`}
                                className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold text-slate-700 hover:bg-white cursor-pointer transition"
                              >
                                +
                              </m.button>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="text-sm font-black text-[#1E293B] tabular-nums">
                                {formatMoney(p.price * item.qty)}
                              </span>
                              <m.button
                                type="button"
                                whileTap={{ scale: 0.85 }}
                                onClick={() => onRemove(item.id)}
                                aria-label={`Remove ${p.title}`}
                                className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </m.button>
                            </div>
                          </div>
                        </div>
                      </m.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>

            {/* Footer Checkout Summary */}
            <div className="border-t border-[#e7e0d8] px-6 py-5 bg-white space-y-3">
              <div className="space-y-1.5 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Craft Subtotal</span>
                  <span id="cartSubtotal" className="font-semibold text-slate-700 tabular-nums">
                    {formatMoney(total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Courier Shipping</span>
                  <span className={`font-semibold tabular-nums ${qualifiesForFreeShipping ? 'text-emerald-600' : 'text-slate-700'}`}>
                    {cart.length === 0 ? '—' : qualifiesForFreeShipping ? 'FREE' : formatMoney(standardShippingFee)}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-baseline pt-2 border-t border-[#f0eae1]">
                <span className="font-bold text-base text-[#1E293B]">Estimated Total</span>
                <span id="cartTotal" className="text-xl font-black text-[#1E293B] tabular-nums">
                  {formatMoney(cart.length === 0 ? 0 : total + effectiveShipping)}
                </span>
              </div>

              <m.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={onProceedCheckout}
                disabled={cart.length === 0}
                className="w-full btn-terracotta font-semibold py-3.5 rounded-full flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                <CreditCard className="w-4 h-4" />
                <span>Proceed to Checkout</span>
              </m.button>
            </div>
          </m.div>
        </>
      )}
    </AnimatePresence>
  );
};
