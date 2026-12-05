'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Check, Copy, Database, ExternalLink, Eye, EyeOff, FolderKanban, LayoutDashboard, LogOut, Menu, Package, Pencil, Plus, Search, Settings, Sparkles, Star, Trash2, X, } from 'lucide-react';
import { BOOTSTRAP_ADMIN_EMAIL, WHATSAPP_CONFIG, } from '../../types';
import { auth, firebaseProjectConfig } from '../../lib/firebase';
import { deleteProduct, seedStarterCatalog, subscribeAdminProducts, subscribeCategories, toggleProductFeatured, toggleProductStatus, verifyAdminAccess, } from '../../lib/catalogService';
import { SafeImage } from '../SafeImage';
import { AdminLogin } from './AdminLogin';
import { ProductForm } from './ProductForm';
import { CategoryManager } from './CategoryManager';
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
export function AdminDashboard({ onNavigateStorefront }) {
    const [user, setUser] = useState(null);
    const [authReady, setAuthReady] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [editingProduct, setEditingProduct] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(null);
    const [deletingProduct, setDeletingProduct] = useState(false);
    const [seeding, setSeeding] = useState(false);
    const [toast, setToast] = useState(null);
    const [errorBanner, setErrorBanner] = useState(null);
    const [copiedRules, setCopiedRules] = useState(false);
    const showToast = (message) => {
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
            const allowed = await verifyAdminAccess(nextUser.uid, nextUser.email, nextUser.emailVerified);
            setIsAdmin(allowed);
            setAuthReady(true);
        });
        return () => unsub();
    }, []);
    // Attach Firestore realtime listeners ONLY when auth is ready & user is verified admin
    useEffect(() => {
        if (!authReady || !user || !isAdmin)
            return;
        setDataLoading(true);
        let catsDone = false;
        let prodsDone = false;
        const markReady = () => {
            if (catsDone && prodsDone)
                setDataLoading(false);
        };
        const unsubCats = subscribeCategories((data) => {
            setCategories(data);
            catsDone = true;
            markReady();
        }, (err) => {
            setErrorBanner(err.message);
            setDataLoading(false);
        });
        const unsubProds = subscribeAdminProducts((data) => {
            setProducts(data);
            prodsDone = true;
            markReady();
        }, (err) => {
            setErrorBanner(err.message);
            setDataLoading(false);
        });
        return () => {
            unsubCats();
            unsubProds();
        };
    }, [authReady, user, isAdmin]);
    const activeCount = useMemo(() => products.filter((p) => p.status === 'active').length, [products]);
    const inactiveCount = useMemo(() => products.filter((p) => p.status === 'inactive').length, [products]);
    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return products.filter((p) => {
            const matchesQuery = !q ||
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
    const handleEditProduct = (product) => {
        setEditingProduct(product);
        setActiveTab('form');
    };
    const handleToggleStatus = async (product) => {
        setErrorBanner(null);
        const nextStatus = product.status === 'active' ? 'inactive' : 'active';
        try {
            await toggleProductStatus(product.id, nextStatus);
            showToast(nextStatus === 'active'
                ? `"${product.name}" is now active on the storefront.`
                : `"${product.name}" is now hidden from customers.`);
        }
        catch (err) {
            setErrorBanner(err instanceof Error ? err.message : 'Unable to update status.');
        }
    };
    const handleToggleFeatured = async (product) => {
        setErrorBanner(null);
        try {
            await toggleProductFeatured(product.id, !product.featured);
            showToast(!product.featured
                ? `"${product.name}" added to Featured Pieces.`
                : `"${product.name}" removed from Featured Pieces.`);
        }
        catch (err) {
            setErrorBanner(err instanceof Error ? err.message : 'Unable to update featured state.');
        }
    };
    const handleDeleteProduct = async () => {
        if (!confirmDeleteProduct)
            return;
        setDeletingProduct(true);
        setErrorBanner(null);
        try {
            await deleteProduct(confirmDeleteProduct.id);
            showToast(`Deleted "${confirmDeleteProduct.name}".`);
            setConfirmDeleteProduct(null);
        }
        catch (err) {
            setErrorBanner(err instanceof Error ? err.message : 'Unable to delete product.');
        }
        finally {
            setDeletingProduct(false);
        }
    };
    const handleSeedStarterCatalog = async () => {
        if (!user)
            return;
        setSeeding(true);
        setErrorBanner(null);
        try {
            const res = await seedStarterCatalog(user.uid);
            showToast(`Loaded ${res.categoriesCreated} categories and ${res.productsCreated} products into Firestore.`);
        }
        catch (err) {
            setErrorBanner(err instanceof Error ? err.message : 'Unable to load starter collection.');
        }
        finally {
            setSeeding(false);
        }
    };
    const handleCopyStorageRules = async () => {
        try {
            await navigator.clipboard.writeText(STORAGE_RULES_SNIPPET);
            setCopiedRules(true);
            setTimeout(() => setCopiedRules(false), 2000);
        }
        catch {
            // Clipboard unavailable
        }
    };
    // Auth loading state
    if (!authReady) {
        return (_jsx("div", { className: "min-h-screen bg-[#0F172A] flex items-center justify-center text-slate-300 text-sm", children: "Verifying administrator session..." }));
    }
    // Unauthenticated or unauthorized -> render private login screen
    if (!user || !isAdmin) {
        return (_jsx(AdminLogin, { user: user, isUnauthorized: Boolean(user && !isAdmin), onNavigateStorefront: onNavigateStorefront }));
    }
    const navItems = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'products', label: 'Manage Products', icon: Package },
        { id: 'form', label: editingProduct ? 'Edit Product' : 'Add Product', icon: Plus },
        { id: 'categories', label: 'Categories', icon: FolderKanban },
        { id: 'setup', label: 'Setup & Rules', icon: Settings },
    ];
    const breadcrumbLabel = {
        overview: 'Overview',
        products: 'Manage Products',
        form: editingProduct ? `Edit / ${editingProduct.name}` : 'Add New Product',
        categories: 'Categories',
        setup: 'Firebase & Storage Setup',
    };
    return (_jsxs("div", { className: "min-h-screen bg-[#F8FAFC] text-slate-900 flex", children: [mobileSidebarOpen && (_jsx("button", { type: "button", onClick: () => setMobileSidebarOpen(false), "aria-label": "Close sidebar", className: "fixed inset-0 z-40 bg-slate-950/50 lg:hidden cursor-pointer" })), _jsxs("aside", { className: `fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0F172A] text-slate-200 flex flex-col justify-between border-r border-slate-800 transition-transform duration-200 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`, children: [_jsxs("div", { children: [_jsxs("div", { className: "h-16 px-5 flex items-center justify-between border-b border-slate-800", children: [_jsx("span", { className: "font-semibold text-white tracking-tight whitespace-nowrap", children: "Kova Admin" }), _jsx("button", { type: "button", onClick: () => setMobileSidebarOpen(false), "aria-label": "Close menu", className: "lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer", children: _jsx(X, { className: "w-4 h-4", "aria-hidden": "true" }) })] }), _jsx("nav", { "aria-label": "Admin navigation", className: "p-3 space-y-1", children: navItems.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = activeTab === item.id;
                                    return (_jsxs("button", { type: "button", onClick: () => {
                                            if (item.id === 'form' && activeTab !== 'form') {
                                                setEditingProduct(null);
                                            }
                                            setActiveTab(item.id);
                                            setMobileSidebarOpen(false);
                                        }, className: `w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${isActive
                                            ? 'bg-slate-800 text-white'
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`, children: [_jsx(Icon, { className: "w-4 h-4 shrink-0", "aria-hidden": "true" }), _jsx("span", { className: "truncate", children: item.label })] }, item.id));
                                }) })] }), _jsxs("div", { className: "p-4 border-t border-slate-800 space-y-2", children: [_jsxs("div", { className: "px-2 py-1.5", children: [_jsx("p", { className: "text-xs font-medium text-white truncate", children: user.displayName || 'Administrator' }), _jsx("p", { className: "text-[11px] font-mono text-slate-400 truncate", children: user.email })] }), _jsxs("button", { type: "button", onClick: onNavigateStorefront, className: "w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer", children: [_jsx(ExternalLink, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "View Live Storefront"] }), _jsxs("button", { type: "button", onClick: () => void signOut(auth), className: "w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer", children: [_jsx(LogOut, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Sign Out"] })] })] }), _jsxs("div", { className: "flex-1 min-w-0 flex flex-col", children: [_jsxs("header", { className: "sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4", children: [_jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [_jsx("button", { type: "button", onClick: () => setMobileSidebarOpen(true), "aria-label": "Open admin menu", className: "lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer", children: _jsx(Menu, { className: "w-5 h-5", "aria-hidden": "true" }) }), _jsxs("div", { className: "flex items-center gap-2 text-sm min-w-0", children: [_jsx("span", { className: "text-slate-400 whitespace-nowrap", children: "Admin" }), _jsx("span", { className: "text-slate-300", "aria-hidden": "true", children: "/" }), _jsx("span", { className: "font-semibold text-slate-900 truncate", children: breadcrumbLabel[activeTab] })] })] }), _jsx("div", { className: "flex items-center gap-3 shrink-0", children: activeTab !== 'form' && (_jsxs("button", { type: "button", onClick: handleOpenAddProduct, className: "inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer", children: [_jsx(Plus, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Add New Product"] })) })] }), _jsxs("main", { className: "flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto", children: [toast && (_jsxs("div", { className: "mb-6 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-3", children: [_jsx("span", { children: toast }), _jsx("button", { type: "button", onClick: () => setToast(null), "aria-label": "Dismiss notification", className: "text-emerald-700 hover:text-emerald-900 cursor-pointer", children: _jsx(X, { className: "w-4 h-4", "aria-hidden": "true" }) })] })), errorBanner && (_jsxs("div", { className: "mb-6 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-3", children: [_jsx("span", { children: errorBanner }), _jsx("button", { type: "button", onClick: () => setErrorBanner(null), "aria-label": "Dismiss error", className: "text-red-700 hover:text-red-900 cursor-pointer", children: _jsx(X, { className: "w-4 h-4", "aria-hidden": "true" }) })] })), activeTab === 'overview' && (_jsxs("div", { className: "space-y-8", children: [_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-semibold text-slate-900", children: "Dashboard Overview" }), _jsx("p", { className: "text-sm text-slate-500 mt-1", children: "Manage your live Firestore product catalog and WhatsApp storefront." })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3 shrink-0", children: [_jsxs("button", { type: "button", onClick: handleOpenAddProduct, className: "inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer", children: [_jsx(Plus, { className: "w-4 h-4", "aria-hidden": "true" }), "Add New Product"] }), products.length === 0 && !dataLoading && (_jsxs("button", { type: "button", disabled: seeding, onClick: () => void handleSeedStarterCatalog(), className: "inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer", children: [_jsx(Sparkles, { className: "w-4 h-4", "aria-hidden": "true" }), seeding ? 'Populating Firestore...' : 'Load Starter Collection'] }))] })] }), _jsxs("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-4", children: [_jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Total Products" }), _jsx("p", { className: "text-3xl font-semibold text-slate-900 mt-2 font-mono tabular-nums", children: dataLoading ? 'â€”' : products.length })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Active on Storefront" }), _jsx("p", { className: "text-3xl font-semibold text-emerald-700 mt-2 font-mono tabular-nums", children: dataLoading ? 'â€”' : activeCount })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Inactive / Hidden" }), _jsx("p", { className: "text-3xl font-semibold text-slate-600 mt-2 font-mono tabular-nums", children: dataLoading ? 'â€”' : inactiveCount })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-5", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Total Categories" }), _jsx("p", { className: "text-3xl font-semibold text-slate-900 mt-2 font-mono tabular-nums", children: dataLoading ? 'â€”' : categories.length })] })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: [_jsxs("div", { className: "px-6 py-4 border-b border-slate-200 flex items-center justify-between", children: [_jsx("h2", { className: "text-sm font-semibold text-slate-900", children: "Recently Added Products" }), _jsx("button", { type: "button", onClick: () => setActiveTab('products'), className: "text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer", children: "View all products" })] }), dataLoading ? (_jsx("div", { className: "p-8 text-center text-sm text-slate-500", children: "Loading products from Firestore..." })) : recentProducts.length === 0 ? (_jsxs("div", { className: "p-10 text-center space-y-4", children: [_jsx("p", { className: "text-sm text-slate-600", children: "Your Firestore catalog is currently empty. Add your first product manually or load the starter bean bag collection." }), _jsxs("div", { className: "flex flex-wrap items-center justify-center gap-3", children: [_jsx("button", { type: "button", onClick: handleOpenAddProduct, className: "px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer", children: "Add First Product" }), _jsx("button", { type: "button", disabled: seeding, onClick: () => void handleSeedStarterCatalog(), className: "px-4 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer", children: seeding ? 'Loading...' : 'Load 5 Starter Bean Bags' })] })] })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left border-collapse", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600", children: [_jsx("th", { className: "py-3 px-6", children: "Product" }), _jsx("th", { className: "py-3 px-4", children: "Category" }), _jsx("th", { className: "py-3 px-4", children: "Visibility" }), _jsx("th", { className: "py-3 px-6 text-right", children: "Actions" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100 text-sm", children: recentProducts.map((prod) => (_jsxs("tr", { className: "hover:bg-slate-50/70", children: [_jsx("td", { className: "py-3 px-6", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "w-12 h-9 rounded-md overflow-hidden bg-slate-100 shrink-0", children: _jsx(SafeImage, { src: prod.images[0], alt: prod.name, className: "w-full h-full object-cover" }) }), _jsx("span", { className: "font-medium text-slate-900 truncate max-w-[260px]", children: prod.name })] }) }), _jsx("td", { className: "py-3 px-4 text-xs text-slate-600", children: prod.categoryName }), _jsx("td", { className: "py-3 px-4", children: _jsx("span", { className: `text-xs font-medium ${prod.status === 'active'
                                                                                ? 'text-emerald-700'
                                                                                : 'text-slate-500'}`, children: prod.status === 'active' ? 'Active' : 'Inactive' }) }), _jsx("td", { className: "py-3 px-6 text-right whitespace-nowrap", children: _jsx("button", { type: "button", onClick: () => handleEditProduct(prod), className: "text-xs font-medium text-slate-700 hover:text-slate-900 underline cursor-pointer", children: "Edit" }) })] }, prod.id))) })] }) }))] })] })), activeTab === 'products' && (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-semibold text-slate-900", children: "Manage Products" }), _jsx("p", { className: "text-sm text-slate-500 mt-1", children: "Edit details, swap images, toggle active status, or remove items from the public catalog." })] }), _jsxs("span", { className: "text-xs font-mono text-slate-500 tabular-nums", children: ["Showing ", filteredProducts.length, " of ", products.length] })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white p-4 rounded-xl border border-slate-200", children: [_jsxs("div", { className: "sm:col-span-5 relative", children: [_jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none", "aria-hidden": "true" }), _jsx("input", { type: "search", value: searchQuery, onChange: (e) => setSearchQuery(e.target.value), placeholder: "Search products...", "aria-label": "Search admin products", className: "w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" })] }), _jsx("div", { className: "sm:col-span-4", children: _jsxs("select", { value: filterCategory, onChange: (e) => setFilterCategory(e.target.value), "aria-label": "Filter by category", className: "w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900", children: [_jsx("option", { value: "all", children: "All Categories" }), categories.map((cat) => (_jsx("option", { value: cat.id, children: cat.name }, cat.id)))] }) }), _jsx("div", { className: "sm:col-span-3", children: _jsxs("select", { value: filterStatus, onChange: (e) => setFilterStatus(e.target.value), "aria-label": "Filter by status", className: "w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900", children: [_jsx("option", { value: "all", children: "All Statuses" }), _jsx("option", { value: "active", children: "Active Only" }), _jsx("option", { value: "inactive", children: "Inactive Only" })] }) })] }), _jsx("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: dataLoading ? (_jsx("div", { className: "p-10 text-center text-sm text-slate-500", children: "Loading products..." })) : filteredProducts.length === 0 ? (_jsxs("div", { className: "p-12 text-center space-y-3", children: [_jsx("p", { className: "text-sm text-slate-600", children: products.length === 0
                                                        ? 'No products added yet.'
                                                        : 'No products match your current search or filters.' }), products.length === 0 && (_jsx("button", { type: "button", onClick: handleOpenAddProduct, className: "px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer", children: "Add New Product" }))] })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left border-collapse", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600", children: [_jsx("th", { className: "py-3 px-6", children: "Product" }), _jsx("th", { className: "py-3 px-4", children: "Category" }), _jsx("th", { className: "py-3 px-4", children: "Photos" }), _jsx("th", { className: "py-3 px-4", children: "Status" }), _jsx("th", { className: "py-3 px-4", children: "Featured" }), _jsx("th", { className: "py-3 px-6 text-right", children: "Actions" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100 text-sm", children: filteredProducts.map((product) => (_jsxs("tr", { className: "hover:bg-slate-50/70", children: [_jsx("td", { className: "py-3.5 px-6", children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "w-14 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0", children: _jsx(SafeImage, { src: product.images[0], alt: product.name, className: "w-full h-full object-cover" }) }), _jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-medium text-slate-900 truncate max-w-[240px]", children: product.name }), _jsx("p", { className: "text-xs text-slate-500 truncate max-w-[240px]", children: product.description })] })] }) }), _jsx("td", { className: "py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap", children: product.categoryName }), _jsx("td", { className: "py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums", children: product.images.length }), _jsx("td", { className: "py-3.5 px-4 whitespace-nowrap", children: _jsx("button", { type: "button", onClick: () => void handleToggleStatus(product), title: product.status === 'active'
                                                                            ? 'Click to hide from public catalog'
                                                                            : 'Click to publish to public catalog', className: `inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${product.status === 'active'
                                                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                                                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'}`, children: product.status === 'active' ? (_jsxs(_Fragment, { children: [_jsx(Eye, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Active"] })) : (_jsxs(_Fragment, { children: [_jsx(EyeOff, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Inactive"] })) }) }), _jsx("td", { className: "py-3.5 px-4 whitespace-nowrap", children: _jsxs("button", { type: "button", onClick: () => void handleToggleFeatured(product), "aria-label": product.featured
                                                                            ? `Remove ${product.name} from featured`
                                                                            : `Feature ${product.name}`, className: `inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${product.featured
                                                                            ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                                                                            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`, children: [_jsx(Star, { className: `w-3.5 h-3.5 ${product.featured ? 'fill-amber-500 text-amber-500' : ''}`, "aria-hidden": "true" }), product.featured ? 'Yes' : 'No'] }) }), _jsx("td", { className: "py-3.5 px-6 text-right whitespace-nowrap", children: _jsxs("div", { className: "inline-flex items-center gap-1", children: [_jsx("button", { type: "button", onClick: () => handleEditProduct(product), "aria-label": `Edit ${product.name}`, className: "p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer", children: _jsx(Pencil, { className: "w-4 h-4", "aria-hidden": "true" }) }), _jsx("button", { type: "button", onClick: () => setConfirmDeleteProduct(product), "aria-label": `Delete ${product.name}`, className: "p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer", children: _jsx(Trash2, { className: "w-4 h-4", "aria-hidden": "true" }) })] }) })] }, product.id))) })] }) })) })] })), activeTab === 'form' && (_jsx("div", { className: "bg-white border border-slate-200 rounded-xl p-6 sm:p-8", children: _jsx(ProductForm, { adminUid: user.uid, categories: categories, editingProduct: editingProduct, onSaved: (msg) => {
                                        setEditingProduct(null);
                                        setActiveTab('products');
                                        showToast(msg);
                                    }, onCancel: () => {
                                        setEditingProduct(null);
                                        setActiveTab('products');
                                    }, onGoToCategories: () => setActiveTab('categories') }, editingProduct?.id ?? 'new-product') })), activeTab === 'categories' && (_jsx(CategoryManager, { adminUid: user.uid, categories: categories, products: products, onNotify: showToast })), activeTab === 'setup' && (_jsxs("div", { className: "space-y-6 max-w-4xl", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-semibold text-slate-900", children: "Firebase & WhatsApp Configuration" }), _jsx("p", { className: "text-sm text-slate-500 mt-1", children: "Active backend project details and Storage security rules reference." })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6 space-y-4", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm font-semibold text-slate-900", children: [_jsx(Database, { className: "w-4 h-4 text-emerald-700", "aria-hidden": "true" }), "Connected Firebase Services"] }), _jsxs("dl", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs", children: [_jsxs("div", { className: "p-3.5 rounded-lg bg-slate-50 border border-slate-200", children: [_jsx("dt", { className: "text-slate-500 mb-1", children: "Firebase Project ID" }), _jsx("dd", { className: "font-mono text-slate-900", children: firebaseProjectConfig.projectId })] }), _jsxs("div", { className: "p-3.5 rounded-lg bg-slate-50 border border-slate-200", children: [_jsx("dt", { className: "text-slate-500 mb-1", children: "Firestore Database ID" }), _jsx("dd", { className: "font-mono text-slate-900 break-all", children: firebaseProjectConfig.firestoreDatabaseId || '(default)' })] }), _jsxs("div", { className: "p-3.5 rounded-lg bg-slate-50 border border-slate-200", children: [_jsx("dt", { className: "text-slate-500 mb-1", children: "Firebase Storage Bucket" }), _jsx("dd", { className: "font-mono text-slate-900 break-all", children: firebaseProjectConfig.storageBucket })] }), _jsxs("div", { className: "p-3.5 rounded-lg bg-slate-50 border border-slate-200", children: [_jsx("dt", { className: "text-slate-500 mb-1", children: "WhatsApp Ordering Endpoint" }), _jsxs("dd", { className: "font-mono text-slate-900", children: [WHATSAPP_CONFIG.baseUrl, " (", WHATSAPP_CONFIG.localNumber, ")"] })] })] })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl p-6 space-y-4", children: [_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-sm font-semibold text-slate-900", children: "Firebase Storage Rules (for Direct Photo Uploads)" }), _jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: ["Firestore security rules are deployed automatically. If direct file upload reports a Storage error, open", ' ', _jsx("a", { href: `https://console.firebase.google.com/project/${firebaseProjectConfig.projectId}/storage`, target: "_blank", rel: "noopener noreferrer", className: "text-slate-900 font-medium underline", children: "Firebase Console \u2192 Storage" }), ", click Get Started if not yet enabled, and paste these rules under Storage \u2192 Rules."] })] }), _jsx("button", { type: "button", onClick: () => void handleCopyStorageRules(), className: "inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer", children: copiedRules ? (_jsxs(_Fragment, { children: [_jsx(Check, { className: "w-3.5 h-3.5 text-emerald-700", "aria-hidden": "true" }), "Copied"] })) : (_jsxs(_Fragment, { children: [_jsx(Copy, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Copy storage.rules"] })) })] }), _jsx("pre", { className: "p-4 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed", children: STORAGE_RULES_SNIPPET })] })] }))] })] }), confirmDeleteProduct && (_jsxs("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4", role: "dialog", "aria-modal": "true", "aria-label": "Confirm delete product", children: [_jsx("button", { type: "button", onClick: () => setConfirmDeleteProduct(null), "aria-label": "Cancel deletion", className: "fixed inset-0 bg-slate-950/50 cursor-pointer" }), _jsxs("div", { className: "relative z-10 max-w-md w-full bg-white rounded-xl border border-slate-200 p-6 shadow-xl", children: [_jsx("h3", { className: "text-base font-semibold text-slate-900", children: "Delete Product?" }), _jsxs("p", { className: "text-sm text-slate-600 mt-2 leading-relaxed", children: ["Are you sure you want to permanently remove", ' ', _jsx("span", { className: "font-semibold text-slate-900", children: confirmDeleteProduct.name }), "? It will be immediately removed from the public catalog."] }), _jsxs("div", { className: "mt-6 flex items-center justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => setConfirmDeleteProduct(null), className: "px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer", children: "Cancel" }), _jsx("button", { type: "button", disabled: deletingProduct, onClick: () => void handleDeleteProduct(), className: "px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg cursor-pointer", children: deletingProduct ? 'Deleting...' : 'Delete Product' })] })] })] }))] }));
}
