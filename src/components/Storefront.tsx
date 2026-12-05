import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Menu,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  HERO_IMAGE_PATH,
  WHATSAPP_CONFIG,
  type CartItem,
  type Category,
  type Product,
} from '../types';
import { subscribeCategories, subscribePublicProducts } from '../lib/catalogService';
import { buildDirectInquiryUrl } from '../lib/whatsapp';
import { SafeImage } from './SafeImage';
import { CartDrawer } from './CartDrawer';
import { ProductDetailModal } from './ProductDetailModal';

interface StorefrontProps {
  cart: CartItem[];
  onAddToCart: (product: Product, quantity?: number) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onNavigateAdmin: () => void;
}

export function Storefront({
  cart,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onNavigateAdmin,
}: StorefrontProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  useEffect(() => {
    let categoriesLoaded = false;
    let productsLoaded = false;

    const finishCheck = () => {
      if (categoriesLoaded && productsLoaded) {
        setLoading(false);
      }
    };

    const unsubCategories = subscribeCategories(
      (data) => {
        setCategories(data);
        categoriesLoaded = true;
        finishCheck();
      },
      (err) => {
        setErrorMessage(err.message);
        setLoading(false);
      }
    );

    const unsubProducts = subscribePublicProducts(
      (data) => {
        setProducts(data);
        productsLoaded = true;
        finishCheck();
      },
      (err) => {
        setErrorMessage(err.message);
        setLoading(false);
      }
    );

    return () => {
      unsubCategories();
      unsubProducts();
    };
  }, []);

  const totalBagItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 3),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategoryId === 'all' || product.categoryId === selectedCategoryId;
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.categoryName.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategoryId, searchQuery]);

  const handleQuickAdd = (product: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onAddToCart(product, 1);
    setAddedFeedbackId(product.id);
    setTimeout(() => {
      setAddedFeedbackId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#141619]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#FAF9F7]/95 backdrop-blur-md border-b border-[#E6E6E2]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-Element Wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-semibold tracking-tight text-[#141619] whitespace-nowrap shrink-0"
          >
            Kova Lounge
          </a>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525866]"
          >
            <a
              href="#featured"
              className="hover:text-[#141619] transition-colors whitespace-nowrap shrink-0"
            >
              Featured
            </a>
            <a
              href="#categories"
              className="hover:text-[#141619] transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#catalog"
              className="hover:text-[#141619] transition-colors whitespace-nowrap shrink-0"
            >
              Catalog
            </a>
            <a
              href="#contact"
              className="hover:text-[#141619] transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          {/* Zone 3: Single Primary Action (Shopping Bag) + Mobile Menu Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open shopping bag with ${totalBagItems} items`}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Bag</span>
              <span className="font-mono tabular-nums">({totalBagItems})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-10 h-10 rounded-lg flex items-center justify-center text-[#141619] hover:bg-[#EFEFED] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#FAF9F7] border-b border-[#E6E6E2] px-4 py-4 space-y-2">
            {[
              { label: 'Featured', href: '#featured' },
              { label: 'Categories', href: '#categories' },
              { label: 'Catalog', href: '#catalog' },
              { label: 'Contact', href: '#contact' },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#141619] hover:text-[#14532D]"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Editorial Hero Split Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-14 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#525866] tracking-wide mb-4">
                Architectural Bean Bags · Direct WhatsApp Ordering
              </p>
              <h1
                className="font-display font-medium text-[#141619] leading-[1.1] tracking-tight text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
              >
                Sculpted soft seating for unhurried living.
              </h1>
              <p className="text-base text-[#4A505C] leading-relaxed mt-5 max-w-lg">
                Browse our made-to-order collection of bouclé loungers, wide-wale corduroy chairs, floor sofas, and outdoor daybeds. Select your pieces and send your order directly on WhatsApp.
              </p>

              <div className="flex flex-wrap items-center gap-4 mt-8">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Catalog
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href={buildDirectInquiryUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#141619] bg-white hover:bg-[#F2F1EE] border border-[#DCDCD7] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] lg:min-h-[460px] rounded-2xl overflow-hidden bg-[#EAEAE6]">
                <SafeImage
                  src={HERO_IMAGE_PATH}
                  alt="Sculptural charcoal bouclé bean bag lounge chair and matching ottoman in a sunlit modern living room"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Featured Products Section (Dynamic from Firestore) */}
        {!loading && featuredProducts.length > 0 && (
          <section
            id="featured"
            className="border-t border-[#E6E6E2] bg-white py-16 lg:py-20"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-medium text-[#525866] mb-2">Studio Selection</p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#141619]">
                    Featured Pieces
                  </h2>
                </div>
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline whitespace-nowrap"
                >
                  View all {products.length} products
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                {featuredProducts.map((product) => {
                  const isAdded = addedFeedbackId === product.id;
                  return (
                    <article
                      key={product.id}
                      onClick={() => setSelectedProduct(product)}
                      className="group cursor-pointer flex flex-col bg-[#FAF9F7] rounded-xl overflow-hidden border border-[#EAEAE6] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFEFED]">
                        <SafeImage
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-xs text-[#6B7280]">{product.categoryName}</p>
                          <h3 className="text-base font-semibold text-[#141619] mt-1 group-hover:text-[#14532D] transition-colors">
                            {product.name}
                          </h3>
                          <p className="text-sm text-[#525866] mt-2 line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-[#E6E6E2]">
                          <span className="text-xs font-medium text-[#525866] group-hover:text-[#141619] transition-colors">
                            View Details
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleQuickAdd(product, e)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#141619] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {isAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Added
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                Add to Bag
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Categories, Search & Complete Product Catalog */}
        <section id="catalog" className="border-t border-[#E6E6E2] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div id="categories" className="scroll-mt-24">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
                <div>
                  <p className="text-xs font-medium text-[#525866] mb-2">
                    Live Collection · Updated Automatically
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#141619]">
                    All Products
                  </h2>
                </div>

                {/* Live Search Bar */}
                <div className="relative w-full lg:w-80">
                  <Search
                    className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products by name..."
                    aria-label="Search products by name"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#DCDCD7] rounded-lg text-[#141619] placeholder:text-[#8E95A2] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/15"
                  />
                </div>
              </div>

              {/* Interactive Category Filter Bar (Segmented Controls) */}
              <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-[#E6E6E2]">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategoryId === 'all'
                      ? 'bg-[#141619] text-white'
                      : 'bg-white text-[#525866] border border-[#E6E6E2] hover:text-[#141619] hover:border-[#CFCFC9]'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#141619] text-white'
                        : 'bg-white text-[#525866] border border-[#E6E6E2] hover:text-[#141619] hover:border-[#CFCFC9]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Error Notice */}
            {errorMessage && (
              <div className="mb-8 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                Unable to load catalog right now. Please refresh the page or reach out to us directly on WhatsApp ({WHATSAPP_CONFIG.localNumber}).
              </div>
            )}

            {/* Loading State */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-xl border border-[#EAEAE6] overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-[#EAEAE6]" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-24 bg-[#EAEAE6] rounded" />
                      <div className="h-5 w-3/4 bg-[#EAEAE6] rounded" />
                      <div className="h-4 w-full bg-[#F2F2EE] rounded" />
                      <div className="h-9 w-full bg-[#EAEAE6] rounded-lg mt-4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              /* Clean Empty Catalog State */
              <div className="bg-white border border-[#E6E6E2] rounded-2xl p-12 text-center max-w-2xl mx-auto">
                <h3 className="font-display text-2xl font-medium text-[#141619] mb-2">
                  Collection Coming Soon
                </h3>
                <p className="text-sm text-[#525866] leading-relaxed mb-6">
                  Our catalog is currently being updated with new pieces. You can message us directly on WhatsApp for bespoke bean bags, fabric swatches, and availability.
                </p>
                <a
                  href={buildDirectInquiryUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  Inquire via WhatsApp
                </a>
              </div>
            ) : filteredProducts.length === 0 ? (
              /* Empty Filter / Search Match */
              <div className="bg-white border border-[#E6E6E2] rounded-2xl p-12 text-center max-w-xl mx-auto">
                <h3 className="text-lg font-semibold text-[#141619] mb-2">
                  No matching products found
                </h3>
                <p className="text-sm text-[#525866] mb-6">
                  Try another search keyword or switch back to all categories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategoryId('all');
                  }}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#141619] hover:bg-[#272B30] rounded-lg transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              /* Active Product Grid */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredProducts.map((product) => {
                  const isAdded = addedFeedbackId === product.id;
                  const cartEntry = cart.find((c) => c.productId === product.id);
                  return (
                    <article
                      key={product.id}
                      onClick={() => setSelectedProduct(product)}
                      className="group cursor-pointer flex flex-col bg-white rounded-xl overflow-hidden border border-[#E6E6E2] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F4F4F2]">
                        <SafeImage
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                            <span className="truncate">{product.categoryName}</span>
                            {product.images.length > 1 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums shrink-0">
                                  {product.images.length} photos
                                </span>
                              </>
                            )}
                          </div>

                          <h3 className="text-base font-semibold text-[#141619] mt-1.5 group-hover:text-[#14532D] transition-colors">
                            {product.name}
                          </h3>

                          <p className="text-sm text-[#525866] mt-2 line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-[#EFEFED]">
                          <span className="text-xs font-medium text-[#525866] group-hover:text-[#141619] transition-colors">
                            {cartEntry ? (
                              <span className="text-[#14532D] font-semibold tabular-nums">
                                In bag ({cartEntry.quantity})
                              </span>
                            ) : (
                              'Product Details'
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => handleQuickAdd(product, e)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#141619] hover:bg-[#14532D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {isAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Added
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                Add to Cart
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* How WhatsApp Ordering Works + Contact Strip */}
        <section id="contact" className="border-t border-[#E6E6E2] bg-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-[#525866] mb-2">Direct Studio Ordering</p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#141619] text-balance">
                  Simple ordering, straight on WhatsApp.
                </h2>
                <p className="text-sm text-[#525866] leading-relaxed mt-3 max-w-md">
                  No accounts or complex checkout steps. Add your preferred bean bags and quantities to your selection, then send your list to our team for fabric confirmation and delivery coordination.
                </p>
                <div className="mt-6">
                  <a
                    href={buildDirectInquiryUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    Message {WHATSAPP_CONFIG.localNumber}
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="p-6 rounded-xl bg-[#FAF9F7] border border-[#EAEAE6]">
                  <p className="font-mono text-xs text-[#6B7280] mb-2">01</p>
                  <h3 className="text-sm font-semibold text-[#141619] mb-1.5">Browse &amp; Select</h3>
                  <p className="text-xs text-[#525866] leading-relaxed">
                    Explore silhouettes, fabrics, and dimensions across our live studio collection and add pieces to your bag.
                  </p>
                </div>
                <div className="p-6 rounded-xl bg-[#FAF9F7] border border-[#EAEAE6]">
                  <p className="font-mono text-xs text-[#6B7280] mb-2">02</p>
                  <h3 className="text-sm font-semibold text-[#141619] mb-1.5">Send via WhatsApp</h3>
                  <p className="text-xs text-[#525866] leading-relaxed">
                    Click Order via WhatsApp to open a pre-filled message with your exact product names and quantities.
                  </p>
                </div>
                <div className="p-6 rounded-xl bg-[#FAF9F7] border border-[#EAEAE6]">
                  <p className="font-mono text-xs text-[#6B7280] mb-2">03</p>
                  <h3 className="text-sm font-semibold text-[#141619] mb-1.5">Personal Guidance</h3>
                  <p className="text-xs text-[#525866] leading-relaxed">
                    Confirm fabric shades, fill firmness, and delivery scheduling directly with our studio specialist.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Professional Footer (No Admin Links Exposed) */}
      <footer className="border-t border-[#E6E6E2] bg-[#FAF9F7] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-[#E6E6E2]">
            <div>
              <p className="font-display text-lg font-semibold text-[#141619]">Kova Lounge</p>
              <p className="text-xs text-[#525866] leading-relaxed mt-2 max-w-xs">
                Contemporary bean bags, floor sofas, and soft modular seating crafted for modern homes and studios.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#141619] mb-3">Catalog</h3>
              <ul className="space-y-2 text-xs text-[#525866]">
                <li>
                  <a href="#featured" className="hover:text-[#141619] transition-colors">
                    Featured Pieces
                  </a>
                </li>
                <li>
                  <a href="#categories" className="hover:text-[#141619] transition-colors">
                    Browse Categories
                  </a>
                </li>
                <li>
                  <a href="#catalog" className="hover:text-[#141619] transition-colors">
                    All Products
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[#141619] mb-3">Contact &amp; Orders</h3>
              <ul className="space-y-2 text-xs text-[#525866]">
                <li>
                  WhatsApp:{' '}
                  <a
                    href={buildDirectInquiryUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#14532D] font-medium hover:underline font-mono"
                  >
                    {WHATSAPP_CONFIG.localNumber}
                  </a>
                </li>
                <li>Studio Hours: Mon – Sat, 10:00 AM – 8:00 PM</li>
                <li>Made-to-Order &amp; Custom Fabric Swatches Available</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B7280]">
            <p>© {new Date().getFullYear()} Kova Lounge. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span>Direct WhatsApp Ordering · {WHATSAPP_CONFIG.localNumber}</span>
              <span aria-hidden="true">·</span>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateAdmin();
                }}
                className="text-[#8E95A2] hover:text-[#141619] transition-colors"
              >
                Admin Login
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Product Details Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(product, qty) => onAddToCart(product, qty)}
      />

      {/* Interactive Slide-Over Shopping Bag Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={onUpdateQuantity}
        onRemoveItem={onRemoveItem}
        onClearCart={onClearCart}
      />
    </div>
  );
}
