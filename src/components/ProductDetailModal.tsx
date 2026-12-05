import { useEffect, useState } from 'react';
import { Check, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types';
import { buildDirectInquiryUrl } from '../lib/whatsapp';
import { SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setActiveImageIndex(0);
    setQuantity(1);
    setJustAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const images = product.images.length > 0 ? product.images : [''];
  const currentImage = images[activeImageIndex] || images[0];

  const handleAdd = () => {
    onAddToCart(product, quantity);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close product details"
        className="fixed inset-0 bg-[#141619]/50 backdrop-blur-[2px] cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-5xl bg-white border border-[#E6E6E2] rounded-2xl overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product modal"
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/90 border border-[#E6E6E2] flex items-center justify-center text-[#141619] hover:bg-[#F4F4F2] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Product Gallery */}
          <div className="lg:col-span-7 bg-[#F4F4F2] p-6 sm:p-8 flex flex-col justify-between">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#EAEAE6]">
              <SafeImage
                src={currentImage}
                alt={product.name}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-3 mt-4 overflow-x-auto pb-1">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View photo ${idx + 1} of ${product.name}`}
                    className={`w-20 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border-2 transition-colors cursor-pointer ${
                      idx === activeImageIndex
                        ? 'border-[#14532D]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Contiguous Details & Ordering Module */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-white">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-2">
                <span>{product.categoryName}</span>
                {product.featured && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#14532D] font-medium">Featured Piece</span>
                  </>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#141619] leading-tight text-balance">
                {product.name}
              </h2>

              <p className="text-sm text-[#4A505C] leading-relaxed mt-4 whitespace-pre-line">
                {product.description}
              </p>

              {/* Structured Specs */}
              {product.specs && product.specs.length > 0 && (
                <div className="mt-6 pt-6 border-t border-[#ECECE8]">
                  <h3 className="text-xs font-semibold text-[#141619] tracking-wide mb-3">
                    Specifications &amp; Materials
                  </h3>
                  <dl className="space-y-2.5">
                    {product.specs.map((spec, idx) => {
                      const separatorIndex = spec.indexOf(':');
                      if (separatorIndex > 0) {
                        const label = spec.slice(0, separatorIndex).trim();
                        const val = spec.slice(separatorIndex + 1).trim();
                        return (
                          <div
                            key={`${spec}-${idx}`}
                            className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 text-xs pb-2 border-b border-[#F2F2EE] last:border-b-0 last:pb-0"
                          >
                            <dt className="text-[#6B7280] shrink-0">{label}</dt>
                            <dd className="text-[#141619] font-medium sm:text-right">{val}</dd>
                          </div>
                        );
                      }
                      return (
                        <div key={`${spec}-${idx}`} className="text-xs text-[#4A505C]">
                          {spec}
                        </div>
                      );
                    })}
                  </dl>
                </div>
              )}

              {/* Additional Details */}
              {product.details && (
                <div className="mt-5 pt-5 border-t border-[#ECECE8]">
                  <h3 className="text-xs font-semibold text-[#141619] tracking-wide mb-2">
                    Additional Details
                  </h3>
                  <p className="text-xs text-[#525866] leading-relaxed whitespace-pre-line">
                    {product.details}
                  </p>
                </div>
              )}
            </div>

            {/* Contiguous Ordering Actions */}
            <div className="mt-8 pt-6 border-t border-[#ECECE8] space-y-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#DCDCD7] rounded-lg bg-[#FAF9F7]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-11 flex items-center justify-center text-[#141619] hover:bg-[#EFEFED] rounded-l-lg transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium text-[#141619] font-mono tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-11 flex items-center justify-center text-[#141619] hover:bg-[#EFEFED] rounded-r-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-semibold text-white bg-[#141619] hover:bg-[#272B30] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Added to Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                      Add to Cart
                    </>
                  )}
                </button>
              </div>

              <a
                href={buildDirectInquiryUrl(product.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-medium text-[#14532D] bg-[#F0F7F2] hover:bg-[#E2EFE6] border border-[#C6DFCD] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                Quick Order on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
