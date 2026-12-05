import { useEffect, useState } from 'react';
import { Check, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { WHATSAPP_CONFIG, type CartItem } from '../types';
import { buildCartWhatsAppMessage, buildCartWhatsAppUrl } from '../lib/whatsapp';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [copied, setCopied] = useState(false);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const whatsappUrl = buildCartWhatsAppUrl(items, customerName);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleCopyMessage = async () => {
    const message = buildCartWhatsAppMessage(items, customerName);
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close shopping bag"
        className="fixed inset-0 bg-[#141619]/45 backdrop-blur-[2px] transition-opacity cursor-pointer"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#E6E6E2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6E6E2]">
          <div>
            <h2 className="font-display text-xl font-medium text-[#141619]">Your Selection</h2>
            <p className="text-xs text-[#525866] mt-0.5 tabular-nums">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} selected for WhatsApp inquiry
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#525866] hover:text-[#141619] hover:bg-[#F4F4F2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#F4F4F2] text-[#525866] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-[#141619] mb-1.5">
                Your selection is empty
              </h3>
              <p className="text-sm text-[#525866] max-w-xs leading-relaxed mb-6">
                Browse our bean bags and soft seating catalog to add pieces you would like to order via WhatsApp.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#141619] rounded-lg hover:bg-[#272B30] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Catalog
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECECE8]">
              {items.map((item) => (
                <li key={item.productId} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F4F4F2] shrink-0">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-[#6B7280] truncate">{item.categoryName}</p>
                        <h3 className="text-sm font-semibold text-[#141619] truncate mt-0.5">
                          {item.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="w-8 h-8 rounded-md flex items-center justify-center text-[#6B7280] hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-[#525866]">Quantity</span>
                      <div className="inline-flex items-center border border-[#E2E2DD] rounded-lg bg-[#FAF9F7]">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.productId, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="w-9 h-9 flex items-center justify-center text-[#141619] hover:bg-[#EFEFED] rounded-l-lg transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-9 text-center text-sm font-medium text-[#141619] tabular-nums font-mono">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.productId, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="w-9 h-9 flex items-center justify-center text-[#141619] hover:bg-[#EFEFED] rounded-r-lg transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Action Module */}
        {items.length > 0 && (
          <div className="border-t border-[#E6E6E2] bg-[#FAF9F7] px-6 py-5 space-y-4">
            <div>
              <label
                htmlFor="whatsapp-customer-name"
                className="block text-xs font-medium text-[#525866] mb-1.5"
              >
                Your Name (Optional)
              </label>
              <input
                id="whatsapp-customer-name"
                type="text"
                maxLength={80}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your name to include in the message"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCDCD7] rounded-lg text-[#141619] placeholder:text-[#8E95A2] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/15"
              />
            </div>

            <div className="flex items-center justify-between text-sm pt-1">
              <span className="text-[#525866]">Total Selected Items</span>
              <span className="font-semibold text-[#141619] font-mono tabular-nums">
                {totalItems} {totalItems === 1 ? 'piece' : 'pieces'}
              </span>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors shadow-sm whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Order via WhatsApp
            </a>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525866] hover:text-[#141619] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                    Message copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy message text
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClearCart}
                className="text-xs font-medium text-[#6B7280] hover:text-red-700 transition-colors cursor-pointer"
              >
                Clear selection
              </button>
            </div>

            <p className="text-[11px] text-[#6B7280] leading-relaxed">
              Opens WhatsApp ({WHATSAPP_CONFIG.localNumber}) with your selected items pre-filled so you can review and send directly. No online payment required.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
