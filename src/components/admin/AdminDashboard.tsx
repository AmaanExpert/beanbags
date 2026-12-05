import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  WHATSAPP_CONFIG,
  type Category,
  type Product,
} from '../../types';
import { auth, firebaseProjectConfig } from '../../lib/firebase';
import {
  deleteProduct,
  seedStarterCatalog,
  subscribeAdminProducts,
  subscribeCategories,
  toggleProductFeatured,
  toggleProductStatus,
  verifyAdminAccess,
} from '../../lib/catalogService';
import { SafeImage } from '../SafeImage';
import { AdminLogin } from './AdminLogin';
import { ProductForm } from './ProductForm';
import { CategoryManager } from './CategoryManager';

type AdminTab = 'overview' | 'products' | 'form' | 'categories' | 'setup';

interface AdminDashboardProps {
  onNavigateStorefront: () => void;
}

const STORAGE_RULES_SNIPPET = `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /products/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email == '${BOOTSTRAP_ADMIN_EMAIL}'
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
      allow delete: if request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email == '${BOOTSTRAP_ADMIN_EMAIL}';
    }
  }
}`;

export function AdminDashboard({ onNavigateStorefront }: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedRules, setCopiedRules] = useState(false);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  // Monitor Firebase Auth & verify admin role before attaching any listeners
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      const allowed = await verifyAdminAccess(
        nextUser.uid,
        nextUser.email,
        nextUser.emailVerified
      );
      setIsAdmin(allowed);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Attach Firestore realtime listeners ONLY when auth is ready & user is verified admin
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;

    setDataLoading(true);
    let catsDone = false;
    let prodsDone = false;

    const markReady = () => {
      if (catsDone && prodsDone) setDataLoading(false);
    };

    const unsubCats = subscribeCategories(
      (data) => {
        setCategories(data);
        catsDone = true;
        markReady();
      },
      (err) => {
        setErrorBanner(err.message);
        setDataLoading(false);
      }
    );

    const unsubProds = subscribeAdminProducts(
      (data) => {
        setProducts(data);
        prodsDone = true;
        markReady();
      },
      (err) => {
        setErrorBanner(err.message);
        setDataLoading(false);
      }
    );

    return () => {
      unsubCats();
      unsubProds();
    };
  }, [authReady, user, isAdmin]);

  const activeCount = useMemo(
    () => products.filter((p) => p.status === 'active').length,
    [products]
  );
  const inactiveCount = useMemo(
    () => products.filter((p) => p.status === 'inactive').length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      const matchesCat = filterCategory === 'all' || p.categoryId === filterCategory;
      const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
      return matchesQuery && matchesCat && matchesStatus;
    });
  }, [products, searchQuery, filterCategory, filterStatus]);

  const recentProducts = useMemo(() => products.slice(0, 5), [products]);

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setActiveTab('form');
    setMobileSidebarOpen(false);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setActiveTab('form');
  };

  const handleToggleStatus = async (product: Product) => {
    setErrorBanner(null);
    const nextStatus = product.status === 'active' ? 'inactive' : 'active';
    try {
      await toggleProductStatus(product.id, nextStatus);
      showToast(
        nextStatus === 'active'
          ? `"${product.name}" is now active on the storefront.`
          : `"${product.name}" is now hidden from customers.`
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleToggleFeatured = async (product: Product) => {
    setErrorBanner(null);
    try {
      await toggleProductFeatured(product.id, !product.featured);
      showToast(
        !product.featured
          ? `"${product.name}" added to Featured Pieces.`
          : `"${product.name}" removed from Featured Pieces.`
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update featured state.');
    }
  };

  const handleDeleteProduct = async () => {
    if (!confirmDeleteProduct) return;
    setDeletingProduct(true);
    setErrorBanner(null);
    try {
      await deleteProduct(confirmDeleteProduct.id);
      showToast(`Deleted "${confirmDeleteProduct.name}".`);
      setConfirmDeleteProduct(null);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to delete product.');
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleSeedStarterCatalog = async () => {
    if (!user) return;
    setSeeding(true);
    setErrorBanner(null);
    try {
      const res = await seedStarterCatalog(user.uid);
      showToast(
        `Loaded ${res.categoriesCreated} categories and ${res.productsCreated} products into Firestore.`
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load starter collection.');
    } finally {
      setSeeding(false);
    }
  };

  const handleCopyStorageRules = async () => {
    try {
      await navigator.clipboard.writeText(STORAGE_RULES_SNIPPET);
      setCopiedRules(true);
      setTimeout(() => setCopiedRules(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center text-slate-300 text-sm">
        Verifying administrator session...
      </div>
    );
  }

  // Unauthenticated or unauthorized -> render private login screen
  if (!user || !isAdmin) {
    return (
      <AdminLogin
        user={user}
        isUnauthorized={Boolean(user && !isAdmin)}
        onNavigateStorefront={onNavigateStorefront}
      />
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Manage Products', icon: Package },
    { id: 'form', label: editingProduct ? 'Edit Product' : 'Add Product', icon: Plus },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'setup', label: 'Setup & Rules', icon: Settings },
  ];

  const breadcrumbLabel: Record<AdminTab, string> = {
    overview: 'Overview',
    products: 'Manage Products',
    form: editingProduct ? `Edit / ${editingProduct.name}` : 'Add New Product',
    categories: 'Categories',
    setup: 'Firebase & Storage Setup',
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden cursor-pointer"
        />
      )}

      {/* Dark Slate Admin Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0F172A] text-slate-200 flex flex-col justify-between border-r border-slate-800 transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
            <span className="font-semibold text-white tracking-tight whitespace-nowrap">
              Kova Admin
            </span>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close menu"
              className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Admin navigation" className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'form' && activeTab !== 'form') {
                      setEditingProduct(null);
                    }
                    setActiveTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="px-2 py-1.5">
            <p className="text-xs font-medium text-white truncate">
              {user.displayName || 'Administrator'}
            </p>
            <p className="text-[11px] font-mono text-slate-400 truncate">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={onNavigateStorefront}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            View Live Storefront
          </button>

          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Admin Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap">Admin</span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {breadcrumbLabel[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'form' && (
              <button
                type="button"
                onClick={handleOpenAddProduct}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add New Product
              </button>
            )}
          </div>
        </header>

        {/* Notifications */}
        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {toast && (
            <div className="mb-6 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-3">
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {errorBanner && (
            <div className="mb-6 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-3">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                aria-label="Dismiss error"
                className="text-red-700 hover:text-red-900 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold text-slate-900">Dashboard Overview</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Manage your live Firestore product catalog and WhatsApp storefront.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenAddProduct}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add New Product
                  </button>
                  {products.length === 0 && !dataLoading && (
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={() => void handleSeedStarterCatalog()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      {seeding ? 'Populating Firestore...' : 'Load Starter Collection'}
                    </button>
                  )}
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Total Products</p>
                  <p className="text-3xl font-semibold text-slate-900 mt-2 font-mono tabular-nums">
                    {dataLoading ? '—' : products.length}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Active on Storefront</p>
                  <p className="text-3xl font-semibold text-emerald-700 mt-2 font-mono tabular-nums">
                    {dataLoading ? '—' : activeCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Inactive / Hidden</p>
                  <p className="text-3xl font-semibold text-slate-600 mt-2 font-mono tabular-nums">
                    {dataLoading ? '—' : inactiveCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Total Categories</p>
                  <p className="text-3xl font-semibold text-slate-900 mt-2 font-mono tabular-nums">
                    {dataLoading ? '—' : categories.length}
                  </p>
                </div>
              </div>

              {/* Recently Added Products */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">Recently Added Products</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    View all products
                  </button>
                </div>

                {dataLoading ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Loading products from Firestore...
                  </div>
                ) : recentProducts.length === 0 ? (
                  <div className="p-10 text-center space-y-4">
                    <p className="text-sm text-slate-600">
                      Your Firestore catalog is currently empty. Add your first product manually or load the starter bean bag collection.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleOpenAddProduct}
                        className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                      >
                        Add First Product
                      </button>
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={() => void handleSeedStarterCatalog()}
                        className="px-4 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
                      >
                        {seeding ? 'Loading...' : 'Load 5 Starter Bean Bags'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-6">Product</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Visibility</th>
                          <th className="py-3 px-6 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {recentProducts.map((prod) => (
                          <tr key={prod.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-9 rounded-md overflow-hidden bg-slate-100 shrink-0">
                                  <SafeImage
                                    src={prod.images[0]}
                                    alt={prod.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <span className="font-medium text-slate-900 truncate max-w-[260px]">
                                  {prod.name}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {prod.categoryName}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-xs font-medium ${
                                  prod.status === 'active'
                                    ? 'text-emerald-700'
                                    : 'text-slate-500'
                                }`}
                              >
                                {prod.status === 'active' ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="py-3 px-6 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleEditProduct(prod)}
                                className="text-xs font-medium text-slate-700 hover:text-slate-900 underline cursor-pointer"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MANAGE PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold text-slate-900">Manage Products</h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Edit details, swap images, toggle active status, or remove items from the public catalog.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Showing {filteredProducts.length} of {products.length}
                </span>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200">
                <div className="sm:col-span-5 relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products..."
                    aria-label="Search admin products"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div className="sm:col-span-4">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    aria-label="Filter by category"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={filterStatus}
                    onChange={(e) =>
                      setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')
                    }
                    aria-label="Filter by status"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Inactive Only</option>
                  </select>
                </div>
              </div>

              {/* Products Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {dataLoading ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Loading products...
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="p-12 text-center space-y-3">
                    <p className="text-sm text-slate-600">
                      {products.length === 0
                        ? 'No products added yet.'
                        : 'No products match your current search or filters.'}
                    </p>
                    {products.length === 0 && (
                      <button
                        type="button"
                        onClick={handleOpenAddProduct}
                        className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                      >
                        Add New Product
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-6">Product</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Photos</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Featured</th>
                          <th className="py-3 px-6 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredProducts.map((product) => (
                          <tr key={product.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-14 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0">
                                  <SafeImage
                                    src={product.images[0]}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-900 truncate max-w-[240px]">
                                    {product.name}
                                  </p>
                                  <p className="text-xs text-slate-500 truncate max-w-[240px]">
                                    {product.description}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {product.categoryName}
                            </td>

                            <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                              {product.images.length}
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => void handleToggleStatus(product)}
                                title={
                                  product.status === 'active'
                                    ? 'Click to hide from public catalog'
                                    : 'Click to publish to public catalog'
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                                  product.status === 'active'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                                }`}
                              >
                                {product.status === 'active' ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                    Active
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                    Inactive
                                  </>
                                )}
                              </button>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => void handleToggleFeatured(product)}
                                aria-label={
                                  product.featured
                                    ? `Remove ${product.name} from featured`
                                    : `Feature ${product.name}`
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                  product.featured
                                    ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    product.featured ? 'fill-amber-500 text-amber-500' : ''
                                  }`}
                                  aria-hidden="true"
                                />
                                {product.featured ? 'Yes' : 'No'}
                              </button>
                            </td>

                            <td className="py-3.5 px-6 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleEditProduct(product)}
                                  aria-label={`Edit ${product.name}`}
                                  className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProduct(product)}
                                  aria-label={`Delete ${product.name}`}
                                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ADD / EDIT PRODUCT FORM */}
          {activeTab === 'form' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <ProductForm
                key={editingProduct?.id ?? 'new-product'}
                adminUid={user.uid}
                categories={categories}
                editingProduct={editingProduct}
                onSaved={(msg) => {
                  setEditingProduct(null);
                  setActiveTab('products');
                  showToast(msg);
                }}
                onCancel={() => {
                  setEditingProduct(null);
                  setActiveTab('products');
                }}
                onGoToCategories={() => setActiveTab('categories')}
              />
            </div>
          )}

          {/* TAB 4: MANAGE CATEGORIES */}
          {activeTab === 'categories' && (
            <CategoryManager
              adminUid={user.uid}
              categories={categories}
              products={products}
              onNotify={showToast}
            />
          )}

          {/* TAB 5: SETUP & CONFIGURATION REFERENCE */}
          {activeTab === 'setup' && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">
                  Firebase &amp; WhatsApp Configuration
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Active backend project details and Storage security rules reference.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Database className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  Connected Firebase Services
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500 mb-1">Firebase Project ID</dt>
                    <dd className="font-mono text-slate-900">
                      {firebaseProjectConfig.projectId}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500 mb-1">Firestore Database ID</dt>
                    <dd className="font-mono text-slate-900 break-all">
                      {firebaseProjectConfig.firestoreDatabaseId || '(default)'}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500 mb-1">Firebase Storage Bucket</dt>
                    <dd className="font-mono text-slate-900 break-all">
                      {firebaseProjectConfig.storageBucket}
                    </dd>
                  </div>
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <dt className="text-slate-500 mb-1">WhatsApp Ordering Endpoint</dt>
                    <dd className="font-mono text-slate-900">
                      {WHATSAPP_CONFIG.baseUrl} ({WHATSAPP_CONFIG.localNumber})
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Firebase Storage Rules (for Direct Photo Uploads)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Firestore security rules are deployed automatically. If direct file upload reports a Storage error, open{' '}
                      <a
                        href={`https://console.firebase.google.com/project/${firebaseProjectConfig.projectId}/storage`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-900 font-medium underline"
                      >
                        Firebase Console → Storage
                      </a>
                      , click Get Started if not yet enabled, and paste these rules under Storage → Rules.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyStorageRules()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedRules ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy storage.rules
                      </>
                    )}
                  </button>
                </div>

                <pre className="p-4 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
                  {STORAGE_RULES_SNIPPET}
                </pre>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Delete Product Confirmation Modal (Zero window.confirm) */}
      {confirmDeleteProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete product"
        >
          <button
            type="button"
            onClick={() => setConfirmDeleteProduct(null)}
            aria-label="Cancel deletion"
            className="fixed inset-0 bg-slate-950/50 cursor-pointer"
          />
          <div className="relative z-10 max-w-md w-full bg-white rounded-xl border border-slate-200 p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Delete Product?</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Are you sure you want to permanently remove{' '}
              <span className="font-semibold text-slate-900">
                {confirmDeleteProduct.name}
              </span>
              ? It will be immediately removed from the public catalog.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteProduct(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProduct}
                onClick={() => void handleDeleteProduct()}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {deletingProduct ? 'Deleting...' : 'Delete Product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
