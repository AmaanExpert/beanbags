'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Cloud, ImagePlus, Link2, Loader2, Plus, Star, Trash2, Upload, } from 'lucide-react';
import { SCHEMA_LIMITS, STUDIO_GALLERY_IMAGES, } from '../../types';
import { createCategory, createProduct, isValidAllowedImageUrl, updateProduct, uploadProductImage, } from '../../lib/catalogService';
import { getImageSourceLabel, parseGoogleDriveImageUrl, } from '../../lib/googleDrive';
import { SafeImage } from '../SafeImage';
export function ProductForm({ adminUid, categories, editingProduct, onSaved, onCancel, onGoToCategories, }) {
    const [name, setName] = useState(editingProduct?.name ?? '');
    const [description, setDescription] = useState(editingProduct?.description ?? '');
    const [categoryId, setCategoryId] = useState(editingProduct?.categoryId ?? categories[0]?.id ?? '');
    const [images, setImages] = useState(editingProduct?.images ?? []);
    const [details, setDetails] = useState(editingProduct?.details ?? '');
    const [specs, setSpecs] = useState(editingProduct?.specs && editingProduct.specs.length > 0 ? editingProduct.specs : ['']);
    const [status, setStatus] = useState(editingProduct?.status ?? 'active');
    const [featured, setFeatured] = useState(editingProduct?.featured ?? false);
    const [imageUrlInput, setImageUrlInput] = useState('');
    const [showStudioPicker, setShowStudioPicker] = useState(false);
    const [showDrivePanel, setShowDrivePanel] = useState(false);
    const [driveLinkInput, setDriveLinkInput] = useState('');
    const [drivePreviewUrl, setDrivePreviewUrl] = useState(null);
    const [driveFallbackUrl, setDriveFallbackUrl] = useState(null);
    const [driveFileId, setDriveFileId] = useState(null);
    const [drivePreviewState, setDrivePreviewState] = useState('idle');
    const [driveError, setDriveError] = useState(null);
    const [usedDriveFallback, setUsedDriveFallback] = useState(false);
    const [uploadingCount, setUploadingCount] = useState(0);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadError, setUploadError] = useState(null);
    const [formError, setFormError] = useState(null);
    const [saving, setSaving] = useState(false);
    const [showQuickCat, setShowQuickCat] = useState(false);
    const [quickCatName, setQuickCatName] = useState('');
    const [creatingCat, setCreatingCat] = useState(false);
    const fileInputRef = useRef(null);
    useEffect(() => {
        if (!categoryId && categories.length > 0) {
            setCategoryId(categories[0].id);
        }
    }, [categories, categoryId]);
    const handleQuickCreateCategory = async () => {
        if (!quickCatName.trim())
            return;
        setFormError(null);
        setCreatingCat(true);
        try {
            const newId = await createCategory({ name: quickCatName.trim() }, adminUid);
            setCategoryId(newId);
            setQuickCatName('');
            setShowQuickCat(false);
        }
        catch (err) {
            setFormError(err instanceof Error ? err.message : 'Unable to create category.');
        }
        finally {
            setCreatingCat(false);
        }
    };
    const handleFileUpload = async (files) => {
        if (!files || files.length === 0)
            return;
        setUploadError(null);
        const remainingSlots = SCHEMA_LIMITS.productMaxImages - images.length;
        if (remainingSlots <= 0) {
            setUploadError(`You can attach up to ${SCHEMA_LIMITS.productMaxImages} images per product.`);
            return;
        }
        const selectedFiles = Array.from(files).slice(0, remainingSlots);
        setUploadingCount(selectedFiles.length);
        setUploadProgress(5);
        const uploadedUrls = [];
        const errors = [];
        for (let i = 0; i < selectedFiles.length; i++) {
            const file = selectedFiles[i];
            try {
                const url = await uploadProductImage(file, (pct) => {
                    const overall = Math.round(((i + pct / 100) / selectedFiles.length) * 100);
                    setUploadProgress(overall);
                });
                uploadedUrls.push(url);
            }
            catch (err) {
                errors.push(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
            }
        }
        if (uploadedUrls.length > 0) {
            setImages((prev) => [...prev, ...uploadedUrls].slice(0, SCHEMA_LIMITS.productMaxImages));
        }
        if (errors.length > 0) {
            setUploadError(errors[0]);
        }
        setUploadingCount(0);
        setUploadProgress(0);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };
    const handleAddImageUrl = () => {
        setUploadError(null);
        const trimmed = imageUrlInput.trim();
        if (!trimmed)
            return;
        if (!isValidAllowedImageUrl(trimmed)) {
            setUploadError('Image URL must begin with https:// (up to 2048 characters).');
            return;
        }
        if (images.length >= SCHEMA_LIMITS.productMaxImages) {
            setUploadError(`Maximum ${SCHEMA_LIMITS.productMaxImages} images allowed.`);
            return;
        }
        setImages((prev) => [...prev, trimmed]);
        setImageUrlInput('');
    };
    const handleAddStudioImage = (url) => {
        setUploadError(null);
        if (images.includes(url))
            return;
        if (images.length >= SCHEMA_LIMITS.productMaxImages) {
            setUploadError(`Maximum ${SCHEMA_LIMITS.productMaxImages} images allowed.`);
            return;
        }
        setImages((prev) => [...prev, url]);
    };
    const handleDriveLinkChange = (value) => {
        setDriveLinkInput(value);
        setDriveError(null);
        setUsedDriveFallback(false);
        if (!value.trim()) {
            setDriveFileId(null);
            setDrivePreviewUrl(null);
            setDriveFallbackUrl(null);
            setDrivePreviewState('idle');
            return;
        }
        const parsed = parseGoogleDriveImageUrl(value);
        if (!parsed.ok) {
            setDriveFileId(null);
            setDrivePreviewUrl(null);
            setDriveFallbackUrl(null);
            setDrivePreviewState('error');
            setDriveError(parsed.error);
            return;
        }
        setDriveFileId(parsed.fileId);
        setDrivePreviewUrl(parsed.displayUrl);
        setDriveFallbackUrl(parsed.fallbackUrl);
        setDrivePreviewState('loading');
    };
    const handleDrivePreviewError = () => {
        if (!usedDriveFallback && driveFallbackUrl && drivePreviewUrl !== driveFallbackUrl) {
            setUsedDriveFallback(true);
            setDrivePreviewUrl(driveFallbackUrl);
            setDrivePreviewState('loading');
            return;
        }
        setDrivePreviewState('error');
        setDriveError('Unable to load this Google Drive image. Make sure the file is an image and sharing is set to "Anyone with the link â€“ Viewer" in Google Drive.');
    };
    const handleAddDriveImage = () => {
        setUploadError(null);
        setDriveError(null);
        if (!drivePreviewUrl || drivePreviewState !== 'loaded') {
            setDriveError('Please paste a valid public Google Drive image link and wait for the preview to load.');
            return;
        }
        if (!isValidAllowedImageUrl(drivePreviewUrl)) {
            setDriveError('Converted image URL is invalid.');
            return;
        }
        if (images.includes(drivePreviewUrl)) {
            setDriveError('This Google Drive image is already added to this product.');
            return;
        }
        if (images.length >= SCHEMA_LIMITS.productMaxImages) {
            setDriveError(`Maximum ${SCHEMA_LIMITS.productMaxImages} images allowed.`);
            return;
        }
        setImages((prev) => [...prev, drivePreviewUrl]);
        setDriveLinkInput('');
        setDriveFileId(null);
        setDrivePreviewUrl(null);
        setDriveFallbackUrl(null);
        setDrivePreviewState('idle');
        setUsedDriveFallback(false);
    };
    const handleMakeCover = (index) => {
        if (index === 0)
            return;
        setImages((prev) => {
            const next = [...prev];
            const [chosen] = next.splice(index, 1);
            next.unshift(chosen);
            return next;
        });
    };
    const handleRemoveImage = (index) => {
        setImages((prev) => prev.filter((_, i) => i !== index));
    };
    const handleSpecChange = (index, value) => {
        setSpecs((prev) => prev.map((item, i) => (i === index ? value : item)));
    };
    const handleAddSpecRow = () => {
        if (specs.length >= SCHEMA_LIMITS.productMaxSpecs)
            return;
        setSpecs((prev) => [...prev, '']);
    };
    const handleRemoveSpecRow = (index) => {
        setSpecs((prev) => (prev.length <= 1 ? [''] : prev.filter((_, i) => i !== index)));
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError(null);
        const selectedCategory = categories.find((c) => c.id === categoryId);
        if (!selectedCategory) {
            setFormError('Please select a category before saving this product.');
            return;
        }
        if (!name.trim()) {
            setFormError('Please enter a product name.');
            return;
        }
        if (!description.trim()) {
            setFormError('Please enter a product description.');
            return;
        }
        if (images.length === 0) {
            setFormError('Please upload or select at least one product image.');
            return;
        }
        const cleanSpecs = specs
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, SCHEMA_LIMITS.productMaxSpecs);
        setSaving(true);
        try {
            const payload = {
                name: name.trim(),
                description: description.trim(),
                categoryId: selectedCategory.id,
                categoryName: selectedCategory.name,
                images,
                details: details.trim(),
                specs: cleanSpecs,
                status,
                featured,
            };
            if (editingProduct) {
                await updateProduct(editingProduct.id, payload);
                onSaved(`Updated "${payload.name}" successfully.`);
            }
            else {
                await createProduct(payload, adminUid);
                onSaved(`Added "${payload.name}" to the catalog.`);
            }
        }
        catch (err) {
            setFormError(err instanceof Error ? err.message : 'Unable to save product.');
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsxs("form", { onSubmit: handleSubmit, className: "space-y-8 max-w-4xl", children: [_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-xl font-semibold text-slate-900", children: editingProduct ? 'Edit Product' : 'Add New Product' }), _jsx("p", { className: "text-sm text-slate-500 mt-1", children: "Active products appear immediately on your public customer catalog." })] }), _jsxs("div", { className: "flex items-center gap-3 shrink-0", children: [_jsx("button", { type: "button", onClick: onCancel, className: "px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer", children: "Cancel" }), _jsx("button", { type: "submit", disabled: saving || uploadingCount > 0 || categories.length === 0, className: "px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer", children: saving ? 'Saving...' : 'Save Product' })] })] }), categories.length === 0 && (_jsxs("div", { className: "p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3", children: [_jsxs("div", { className: "flex items-start gap-3", children: [_jsx(AlertCircle, { className: "w-5 h-5 text-amber-700 shrink-0 mt-0.5", "aria-hidden": "true" }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold text-amber-900", children: "No categories created yet" }), _jsx("p", { className: "text-xs text-amber-800 mt-0.5", children: "Create at least one product category first so this product can be organized on the storefront." })] })] }), _jsx("button", { type: "button", onClick: onGoToCategories, className: "px-4 py-2 text-xs font-semibold text-amber-950 bg-amber-200 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer", children: "Create Category" })] })), formError && (_jsx("div", { className: "p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800", children: formError })), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-12 gap-6", children: [_jsxs("div", { className: "md:col-span-7", children: [_jsxs("label", { htmlFor: "prod-name", className: "block text-sm font-medium text-slate-800 mb-1.5", children: ["Product Name ", _jsx("span", { className: "text-red-600", children: "*" })] }), _jsx("input", { id: "prod-name", type: "text", required: true, maxLength: SCHEMA_LIMITS.productNameMax, value: name, onChange: (e) => setName(e.target.value), placeholder: "e.g., Solis Cloud Boucl\u00E9 Lounger", className: "w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" }), _jsxs("p", { className: "text-[11px] text-slate-400 mt-1 text-right font-mono tabular-nums", children: [name.length, "/", SCHEMA_LIMITS.productNameMax] })] }), _jsxs("div", { className: "md:col-span-5", children: [_jsxs("div", { className: "flex items-center justify-between mb-1.5", children: [_jsxs("label", { htmlFor: "prod-category", className: "block text-sm font-medium text-slate-800", children: ["Product Category ", _jsx("span", { className: "text-red-600", children: "*" })] }), _jsx("button", { type: "button", onClick: () => setShowQuickCat((v) => !v), className: "text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer", children: showQuickCat ? 'Close' : '+ New Category' })] }), _jsx("select", { id: "prod-category", required: true, value: categoryId, onChange: (e) => setCategoryId(e.target.value), className: "w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10", children: categories.length === 0 ? (_jsx("option", { value: "", children: "Create a category first" })) : (categories.map((cat) => (_jsx("option", { value: cat.id, children: cat.name }, cat.id)))) }), (showQuickCat || categories.length === 0) && (_jsxs("div", { className: "mt-2 flex items-center gap-2", children: [_jsx("input", { type: "text", maxLength: SCHEMA_LIMITS.categoryNameMax, value: quickCatName, onChange: (e) => setQuickCatName(e.target.value), placeholder: "New category name (e.g. Lounge Chairs)", className: "flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" }), _jsx("button", { type: "button", disabled: creatingCat || !quickCatName.trim(), onClick: () => void handleQuickCreateCategory(), className: "px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer", children: creatingCat ? 'Creating...' : 'Create' })] }))] }), _jsxs("div", { className: "md:col-span-12", children: [_jsxs("label", { htmlFor: "prod-description", className: "block text-sm font-medium text-slate-800 mb-1.5", children: ["Product Description ", _jsx("span", { className: "text-red-600", children: "*" })] }), _jsx("textarea", { id: "prod-description", required: true, rows: 4, maxLength: SCHEMA_LIMITS.productDescriptionMax, value: description, onChange: (e) => setDescription(e.target.value), placeholder: "Describe fabric feel, silhouette, filling support, and ideal spaces...", className: "w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" }), _jsxs("p", { className: "text-[11px] text-slate-400 mt-1 text-right font-mono tabular-nums", children: [description.length, "/", SCHEMA_LIMITS.productDescriptionMax] })] })] }), _jsxs("div", { className: "pt-6 border-t border-slate-200 space-y-4", children: [_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2", children: [_jsxs("div", { children: [_jsxs("h3", { className: "text-sm font-semibold text-slate-900", children: ["Product Images ", _jsx("span", { className: "text-red-600", children: "*" })] }), _jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: ["Choose up to ", SCHEMA_LIMITS.productMaxImages, " images via File Upload, Studio Gallery, or Google Drive Image Link."] })] }), _jsxs("span", { className: "text-xs font-mono text-slate-500 tabular-nums", children: [images.length, "/", SCHEMA_LIMITS.productMaxImages, " images"] })] }), _jsxs("div", { className: "p-5 border border-dashed border-slate-300 rounded-xl bg-slate-50/70", children: [_jsxs("div", { className: "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: "w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0", children: _jsx(Upload, { className: "w-4 h-4", "aria-hidden": "true" }) }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-medium text-slate-900", children: "Add Product Photos" }), _jsx("p", { className: "text-xs text-slate-500", children: "Upload from device (Firebase Storage), select from Studio Gallery, or link from Google Drive" })] })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-2 shrink-0", children: [_jsx("input", { ref: fileInputRef, type: "file", accept: "image/*", multiple: true, onChange: (e) => void handleFileUpload(e.target.files), className: "hidden", id: "product-image-upload" }), _jsxs("label", { htmlFor: "product-image-upload", className: "inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer", children: [_jsx(ImagePlus, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), uploadingCount > 0 ? `Uploading (${uploadProgress}%)` : 'Choose Files'] }), _jsx("button", { type: "button", onClick: () => setShowStudioPicker((v) => !v), className: `px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${showStudioPicker
                                                    ? 'bg-slate-900 text-white border-slate-900'
                                                    : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-100'}`, children: showStudioPicker ? 'Hide Studio Gallery' : 'Studio Gallery' }), _jsxs("button", { type: "button", onClick: () => setShowDrivePanel((v) => !v), className: `inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${showDrivePanel
                                                    ? 'bg-emerald-700 text-white border-emerald-700'
                                                    : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-100'}`, children: [_jsx(Cloud, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), showDrivePanel ? 'Hide Google Drive' : 'Google Drive Image Link'] })] })] }), uploadingCount > 0 && (_jsx("div", { className: "mt-4", children: _jsx("div", { className: "h-1.5 w-full bg-slate-200 rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-emerald-600 transition-all duration-150", style: { width: `${uploadProgress}%` } }) }) })), _jsxs("div", { className: "mt-4 pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-2", children: [_jsxs("div", { className: "relative flex-1", children: [_jsx(Link2, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none", "aria-hidden": "true" }), _jsx("input", { type: "url", value: imageUrlInput, onChange: (e) => setImageUrlInput(e.target.value), placeholder: "Or paste an https:// image URL...", className: "w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" })] }), _jsx("button", { type: "button", onClick: handleAddImageUrl, className: "px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer", children: "Add URL" })] })] }), showStudioPicker && (_jsxs("div", { className: "p-4 rounded-xl bg-white border border-slate-200", children: [_jsx("p", { className: "text-xs font-medium text-slate-700 mb-3", children: "Select from ready-to-use Kova Lounge studio product photography:" }), _jsx("div", { className: "grid grid-cols-2 sm:grid-cols-5 gap-3", children: STUDIO_GALLERY_IMAGES.map((item) => {
                                    const selected = images.includes(item.url);
                                    return (_jsxs("button", { type: "button", onClick: () => handleAddStudioImage(item.url), className: `group text-left rounded-lg overflow-hidden border transition-colors cursor-pointer ${selected
                                            ? 'border-emerald-600 ring-2 ring-emerald-600/20'
                                            : 'border-slate-200 hover:border-slate-400'}`, children: [_jsxs("div", { className: "aspect-[4/3] bg-slate-100 relative", children: [_jsx(SafeImage, { src: item.url, alt: item.label, className: "w-full h-full object-cover" }), selected && (_jsx("div", { className: "absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center", children: _jsx(Check, { className: "w-3 h-3", "aria-hidden": "true" }) }))] }), _jsx("p", { className: "p-2 text-[11px] font-medium text-slate-700 truncate", children: item.label })] }, item.url));
                                }) })] })), showDrivePanel && (_jsxs("div", { className: "p-5 rounded-xl bg-white border border-slate-200 space-y-4", children: [_jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-1", children: [_jsxs("div", { children: [_jsx("h4", { className: "text-xs font-semibold text-slate-900", children: "Google Drive Image Link" }), _jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: ["Paste a Google Drive sharing link. Make sure the file permission is set to", ' ', _jsx("span", { className: "font-medium text-slate-700", children: "Anyone with the link \u2013 Viewer" }), "."] })] }), driveFileId && (_jsxs("span", { className: "text-[11px] font-mono text-slate-500 truncate max-w-[220px]", children: ["ID: ", driveFileId] }))] }), _jsxs("div", { className: "flex flex-col sm:flex-row gap-2", children: [_jsxs("div", { className: "relative flex-1", children: [_jsx(Cloud, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none", "aria-hidden": "true" }), _jsx("input", { type: "url", value: driveLinkInput, onChange: (e) => handleDriveLinkChange(e.target.value), placeholder: "https://drive.google.com/file/d/FILE_ID/view?usp=sharing", "aria-label": "Google Drive image sharing link", className: "w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" })] }), _jsx("button", { type: "button", disabled: drivePreviewState !== 'loaded', onClick: handleAddDriveImage, className: "px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer", children: "Add Google Drive Image" })] }), driveError && (_jsxs("div", { className: "p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2", children: [_jsx(AlertCircle, { className: "w-4 h-4 shrink-0 mt-0.5 text-red-600", "aria-hidden": "true" }), _jsx("span", { children: driveError })] })), drivePreviewUrl && drivePreviewState !== 'error' && (_jsxs("div", { className: "flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200", children: [_jsxs("div", { className: "w-36 aspect-[4/3] rounded-md overflow-hidden bg-slate-200 shrink-0 relative flex items-center justify-center", children: [drivePreviewState === 'loading' && (_jsx(Loader2, { className: "w-5 h-5 text-slate-500 animate-spin absolute", "aria-hidden": "true" })), _jsx("img", { src: drivePreviewUrl, alt: "Google Drive preview", referrerPolicy: "no-referrer", onLoad: () => setDrivePreviewState('loaded'), onError: handleDrivePreviewError, className: `w-full h-full object-cover transition-opacity ${drivePreviewState === 'loaded' ? 'opacity-100' : 'opacity-0'}` })] }), _jsxs("div", { className: "min-w-0 flex-1 space-y-1", children: [_jsx("p", { className: "text-xs font-semibold text-slate-900 flex items-center gap-1.5", children: drivePreviewState === 'loaded' ? (_jsxs(_Fragment, { children: [_jsx(Check, { className: "w-3.5 h-3.5 text-emerald-700", "aria-hidden": "true" }), "Image verified and ready to add"] })) : ('Checking Google Drive image preview...') }), _jsx("p", { className: "text-[11px] font-mono text-slate-500 break-all", children: drivePreviewUrl })] })] }))] })), uploadError && (_jsx("div", { className: "p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed", children: uploadError })), images.length > 0 && (_jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-4", children: images.map((url, idx) => (_jsxs("div", { className: "rounded-xl overflow-hidden border border-slate-200 bg-white flex flex-col", children: [_jsxs("div", { className: "aspect-[4/3] bg-slate-100 relative", children: [_jsx(SafeImage, { src: url, alt: `Product preview ${idx + 1}`, className: "w-full h-full object-cover" }), idx === 0 && (_jsx("span", { className: "absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold bg-slate-900/90 text-white rounded", children: "Cover Photo" }))] }), _jsxs("div", { className: "p-2 flex items-center justify-between gap-2 border-t border-slate-100", children: [_jsx("div", { className: "min-w-0", children: idx > 0 ? (_jsxs("button", { type: "button", onClick: () => handleMakeCover(idx), className: "inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer", children: [_jsx(Star, { className: "w-3 h-3", "aria-hidden": "true" }), "Make Cover"] })) : (_jsx("span", { className: "text-[11px] text-slate-500", children: getImageSourceLabel(url) })) }), _jsx("button", { type: "button", onClick: () => handleRemoveImage(idx), "aria-label": `Remove image ${idx + 1}`, className: "p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer shrink-0", children: _jsx(Trash2, { className: "w-3.5 h-3.5", "aria-hidden": "true" }) })] })] }, `${url}-${idx}`))) }))] }), _jsxs("div", { className: "pt-6 border-t border-slate-200 space-y-6", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("label", { className: "text-sm font-semibold text-slate-900", children: "Product Specifications (Optional)" }), _jsxs("button", { type: "button", onClick: handleAddSpecRow, disabled: specs.length >= SCHEMA_LIMITS.productMaxSpecs, className: "inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 disabled:opacity-40 cursor-pointer", children: [_jsx(Plus, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Add Spec Row"] })] }), _jsxs("p", { className: "text-xs text-slate-500 mb-3", children: ["Use \u201CLabel: Value\u201D format (for example, ", _jsx("span", { className: "font-mono", children: "Dimensions: 105 \u00D7 95 \u00D7 76 cm" }), " or ", _jsx("span", { className: "font-mono", children: "Fabric: Wide-Wale Corduroy" }), ")."] }), _jsx("div", { className: "space-y-2.5", children: specs.map((spec, idx) => (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("input", { type: "text", maxLength: SCHEMA_LIMITS.productSpecLineMax, value: spec, onChange: (e) => handleSpecChange(idx, e.target.value), placeholder: "e.g., Fabric: 100% Heavyweight Boucl\u00E9", className: "flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" }), _jsx("button", { type: "button", onClick: () => handleRemoveSpecRow(idx), "aria-label": `Remove specification ${idx + 1}`, className: "w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer", children: _jsx(Trash2, { className: "w-4 h-4", "aria-hidden": "true" }) })] }, idx))) })] }), _jsxs("div", { children: [_jsx("label", { htmlFor: "prod-details", className: "block text-sm font-semibold text-slate-900 mb-1.5", children: "Additional Product Details (Optional)" }), _jsx("textarea", { id: "prod-details", rows: 3, maxLength: SCHEMA_LIMITS.productDetailsMax, value: details, onChange: (e) => setDetails(e.target.value), placeholder: "Care instructions, lead time, custom fabric options, or liner information...", className: "w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" })] })] }), _jsxs("div", { className: "pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-6", children: [_jsxs("div", { children: [_jsx("span", { className: "block text-sm font-semibold text-slate-900 mb-2", children: "Product Status" }), _jsxs("div", { className: "inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200", children: [_jsx("button", { type: "button", onClick: () => setStatus('active'), className: `px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${status === 'active'
                                            ? 'bg-white text-emerald-700 shadow-sm'
                                            : 'text-slate-600 hover:text-slate-900'}`, children: "Active (Visible)" }), _jsx("button", { type: "button", onClick: () => setStatus('inactive'), className: `px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${status === 'inactive'
                                            ? 'bg-white text-slate-900 shadow-sm'
                                            : 'text-slate-600 hover:text-slate-900'}`, children: "Inactive (Hidden)" })] }), _jsx("p", { className: "text-xs text-slate-500 mt-2", children: "Inactive products are strictly hidden from customers by Firestore security rules." })] }), _jsxs("div", { children: [_jsx("span", { className: "block text-sm font-semibold text-slate-900 mb-2", children: "Homepage Highlight" }), _jsxs("label", { className: "inline-flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-white cursor-pointer", children: [_jsx("input", { type: "checkbox", checked: featured, onChange: (e) => setFeatured(e.target.checked), className: "mt-0.5 w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900" }), _jsxs("span", { children: [_jsx("span", { className: "block text-xs font-semibold text-slate-900", children: "Feature this product on homepage" }), _jsx("span", { className: "block text-xs text-slate-500 mt-0.5", children: "Displays in the Featured Pieces showcase above the full catalog." })] })] })] })] }), _jsxs("div", { className: "pt-6 border-t border-slate-200 flex items-center justify-end gap-3", children: [_jsx("button", { type: "button", onClick: onCancel, className: "px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer", children: "Cancel" }), _jsx("button", { type: "submit", disabled: saving || uploadingCount > 0 || categories.length === 0, className: "px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer", children: saving ? 'Saving Product...' : 'Save Product' })] })] }));
}
