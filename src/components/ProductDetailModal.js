'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Check, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { buildDirectInquiryUrl } from '../lib/whatsapp';
import { SafeImage } from './SafeImage';
export function ProductDetailModal({ product, onClose, onAddToCart, }) {
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [justAdded, setJustAdded] = useState(false);
    useEffect(() => {
        setActiveImageIndex(0);
        setQuantity(1);
        setJustAdded(false);
    }, [product?.id]);
    useEffect(() => {
        if (!product)
            return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [product, onClose]);
    if (!product)
        return null;
    const images = product.images.length > 0 ? product.images : [''];
    const currentImage = images[activeImageIndex] || images[0];
    const handleAdd = () => {
        onAddToCart(product, quantity);
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1600);
    };
    return (_jsxs("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto", role: "dialog", "aria-modal": "true", "aria-label": product.name, children: [_jsx("button", { type: "button", onClick: onClose, "aria-label": "Close product details", className: "fixed inset-0 bg-[#141619]/50 backdrop-blur-[2px] cursor-pointer" }), _jsxs("div", { className: "relative z-10 w-full max-w-5xl bg-white border border-[#E6E6E2] rounded-2xl overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col", children: [_jsx("button", { type: "button", onClick: onClose, "aria-label": "Close product modal", className: "absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/90 border border-[#E6E6E2] flex items-center justify-center text-[#141619] hover:bg-[#F4F4F2] transition-colors cursor-pointer", children: _jsx(X, { className: "w-5 h-5", "aria-hidden": "true" }) }), _jsxs("div", { className: "overflow-y-auto grid grid-cols-1 lg:grid-cols-12", children: [_jsxs("div", { className: "lg:col-span-7 bg-[#F4F4F2] p-6 sm:p-8 flex flex-col justify-between", children: [_jsx("div", { className: "aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#EAEAE6]", children: _jsx(SafeImage, { src: currentImage, alt: product.name, loading: "eager", className: "w-full h-full object-cover" }) }), images.length > 1 && (_jsx("div", { className: "flex items-center gap-3 mt-4 overflow-x-auto pb-1", children: images.map((imgUrl, idx) => (_jsx("button", { type: "button", onClick: () => setActiveImageIndex(idx), "aria-label": `View photo ${idx + 1} of ${product.name}`, className: `w-20 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border-2 transition-colors cursor-pointer ${idx === activeImageIndex
                                                ? 'border-[#14532D]'
                                                : 'border-transparent opacity-70 hover:opacity-100'}`, children: _jsx(SafeImage, { src: imgUrl, alt: `${product.name} view ${idx + 1}`, className: "w-full h-full object-cover" }) }, `${imgUrl}-${idx}`))) }))] }), _jsxs("div", { className: "lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-white", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2 text-xs text-[#6B7280] mb-2", children: [_jsx("span", { children: product.categoryName }), product.featured && (_jsxs(_Fragment, { children: [_jsx("span", { "aria-hidden": "true", children: "\u00B7" }), _jsx("span", { className: "text-[#14532D] font-medium", children: "Featured Piece" })] }))] }), _jsx("h2", { className: "font-display text-2xl sm:text-3xl font-medium text-[#141619] leading-tight text-balance", children: product.name }), _jsx("p", { className: "text-sm text-[#4A505C] leading-relaxed mt-4 whitespace-pre-line", children: product.description }), product.specs && product.specs.length > 0 && (_jsxs("div", { className: "mt-6 pt-6 border-t border-[#ECECE8]", children: [_jsx("h3", { className: "text-xs font-semibold text-[#141619] tracking-wide mb-3", children: "Specifications & Materials" }), _jsx("dl", { className: "space-y-2.5", children: product.specs.map((spec, idx) => {
                                                            const separatorIndex = spec.indexOf(':');
                                                            if (separatorIndex > 0) {
                                                                const label = spec.slice(0, separatorIndex).trim();
                                                                const val = spec.slice(separatorIndex + 1).trim();
                                                                return (_jsxs("div", { className: "flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 text-xs pb-2 border-b border-[#F2F2EE] last:border-b-0 last:pb-0", children: [_jsx("dt", { className: "text-[#6B7280] shrink-0", children: label }), _jsx("dd", { className: "text-[#141619] font-medium sm:text-right", children: val })] }, `${spec}-${idx}`));
                                                            }
                                                            return (_jsx("div", { className: "text-xs text-[#4A505C]", children: spec }, `${spec}-${idx}`));
                                                        }) })] })), product.details && (_jsxs("div", { className: "mt-5 pt-5 border-t border-[#ECECE8]", children: [_jsx("h3", { className: "text-xs font-semibold text-[#141619] tracking-wide mb-2", children: "Additional Details" }), _jsx("p", { className: "text-xs text-[#525866] leading-relaxed whitespace-pre-line", children: product.details })] }))] }), _jsxs("div", { className: "mt-8 pt-6 border-t border-[#ECECE8] space-y-3", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsxs("div", { className: "inline-flex items-center border border-[#DCDCD7] rounded-lg bg-[#FAF9F7]", children: [_jsx("button", { type: "button", onClick: () => setQuantity((q) => Math.max(1, q - 1)), "aria-label": "Decrease quantity", className: "w-10 h-11 flex items-center justify-center text-[#141619] hover:bg-[#EFEFED] rounded-l-lg transition-colors cursor-pointer", children: _jsx(Minus, { className: "w-4 h-4", "aria-hidden": "true" }) }), _jsx("span", { className: "w-10 text-center text-sm font-medium text-[#141619] font-mono tabular-nums", children: quantity }), _jsx("button", { type: "button", onClick: () => setQuantity((q) => Math.min(99, q + 1)), "aria-label": "Increase quantity", className: "w-10 h-11 flex items-center justify-center text-[#141619] hover:bg-[#EFEFED] rounded-r-lg transition-colors cursor-pointer", children: _jsx(Plus, { className: "w-4 h-4", "aria-hidden": "true" }) })] }), _jsx("button", { type: "button", onClick: handleAdd, className: "flex-1 inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-semibold text-white bg-[#141619] hover:bg-[#272B30] rounded-lg transition-colors whitespace-nowrap cursor-pointer", children: justAdded ? (_jsxs(_Fragment, { children: [_jsx(Check, { className: "w-4 h-4", "aria-hidden": "true" }), "Added to Bag"] })) : (_jsxs(_Fragment, { children: [_jsx(ShoppingBag, { className: "w-4 h-4", "aria-hidden": "true" }), "Add to Cart"] })) })] }), _jsxs("a", { href: buildDirectInquiryUrl(product.name), target: "_blank", rel: "noopener noreferrer", className: "w-full inline-flex items-center justify-center gap-2 px-5 h-11 text-sm font-medium text-[#14532D] bg-[#F0F7F2] hover:bg-[#E2EFE6] border border-[#C6DFCD] rounded-lg transition-colors whitespace-nowrap", children: [_jsx(MessageCircle, { className: "w-4 h-4", "aria-hidden": "true" }), "Quick Order on WhatsApp"] })] })] })] })] })] }));
}
