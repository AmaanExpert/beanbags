'use client';
import { jsx as _jsx } from "react/jsx-runtime";

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Storefront } from './components/Storefront';
import { AdminDashboard } from './components/admin/AdminDashboard';
const CART_STORAGE_KEY = 'kova_lounge_whatsapp_bag_v1';
function isAdminLocation() {
    if (typeof window === 'undefined') {
        return false;
    }
    const path = window.location.pathname;
    const hash = window.location.hash;
    return (path === '/admin' ||
        path.startsWith('/admin/') ||
        hash === '#/admin' ||
        hash.startsWith('#/admin/'));
}
function loadInitialCart() {
    if (typeof window === 'undefined') {
        return [];
    }
    try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (!raw)
            return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed))
            return [];
        return parsed.filter((item) => Boolean(item &&
            typeof item.productId === 'string' &&
            typeof item.name === 'string' &&
            typeof item.quantity === 'number' &&
            item.quantity > 0));
    }
    catch {
        return [];
    }
}
export default function App({ initialAdminRoute = false }) {
    const [onAdminRoute, setOnAdminRoute] = useState(initialAdminRoute);
    const [cart, setCart] = useState([]);
    const [cartReady, setCartReady] = useState(false);
    useEffect(() => {
        const syncRoute = () => setOnAdminRoute(isAdminLocation());
        syncRoute();
        window.addEventListener('popstate', syncRoute);
        window.addEventListener('hashchange', syncRoute);
        return () => {
            window.removeEventListener('popstate', syncRoute);
            window.removeEventListener('hashchange', syncRoute);
        };
    }, []);
    useEffect(() => {
        // Read browser-only cart data after hydration to keep server and client markup aligned.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCart(loadInitialCart());
        setCartReady(true);
    }, []);
    useEffect(() => {
        if (!cartReady)
            return;
        try {
            window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
        }
        catch {
            // Ignore storage quota errors in private browsing modes
        }
    }, [cart, cartReady]);
    const navigate = useCallback((nextPath) => {
        if (window.location.pathname !== nextPath || window.location.hash) {
            window.history.pushState({}, '', nextPath);
            setOnAdminRoute(isAdminLocation());
            window.scrollTo({ top: 0, behavior: 'auto' });
        }
    }, []);
    const handleAddToCart = useCallback((product, quantity = 1) => {
        setCart((prev) => {
            const existingIndex = prev.findIndex((item) => item.productId === product.id);
            if (existingIndex >= 0) {
                return prev.map((item, idx) => idx === existingIndex
                    ? {
                        ...item,
                        name: product.name,
                        categoryName: product.categoryName,
                        image: product.images[0] || item.image,
                        quantity: Math.min(99, item.quantity + quantity),
                    }
                    : item);
            }
            return [
                ...prev,
                {
                    productId: product.id,
                    name: product.name,
                    categoryName: product.categoryName,
                    image: product.images[0] || '',
                    quantity: Math.max(1, Math.min(99, quantity)),
                },
            ];
        });
    }, []);
    const handleUpdateQuantity = useCallback((productId, delta) => {
        setCart((prev) => prev
            .map((item) => item.productId === productId
            ? { ...item, quantity: Math.min(99, item.quantity + delta) }
            : item)
            .filter((item) => item.quantity > 0));
    }, []);
    const handleRemoveItem = useCallback((productId) => {
        setCart((prev) => prev.filter((item) => item.productId !== productId));
    }, []);
    const handleClearCart = useCallback(() => {
        setCart([]);
    }, []);
    return (_jsx(ErrorBoundary, { children: onAdminRoute ? (_jsx(AdminDashboard, { onNavigateStorefront: () => navigate('/') })) : (_jsx(Storefront, { cart: cart, onAddToCart: handleAddToCart, onUpdateQuantity: handleUpdateQuantity, onRemoveItem: handleRemoveItem, onClearCart: handleClearCart, onNavigateAdmin: () => navigate('/admin') })) }));
}
