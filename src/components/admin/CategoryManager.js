'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { SCHEMA_LIMITS } from '../../types';
import { createCategory, deleteCategory, updateCategory, } from '../../lib/catalogService';
export function CategoryManager({ adminUid, categories, products, onNotify, }) {
    const [newName, setNewName] = useState('');
    const [newDescription, setNewDescription] = useState('');
    const [creating, setCreating] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState(null);
    const getProductCount = (categoryId) => products.filter((p) => p.categoryId === categoryId).length;
    const handleCreate = async (e) => {
        e.preventDefault();
        setError(null);
        if (!newName.trim()) {
            setError('Please enter a category name.');
            return;
        }
        setCreating(true);
        try {
            await createCategory({ name: newName.trim(), description: newDescription.trim() }, adminUid);
            onNotify(`Category "${newName.trim()}" created.`);
            setNewName('');
            setNewDescription('');
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to create category.');
        }
        finally {
            setCreating(false);
        }
    };
    const startEdit = (cat) => {
        setError(null);
        setEditingId(cat.id);
        setEditName(cat.name);
        setEditDescription(cat.description ?? '');
    };
    const handleSaveEdit = async (categoryId) => {
        setError(null);
        if (!editName.trim()) {
            setError('Category name cannot be empty.');
            return;
        }
        setSavingEdit(true);
        try {
            await updateCategory(categoryId, { name: editName.trim(), description: editDescription.trim() }, products);
            onNotify(`Category updated to "${editName.trim()}".`);
            setEditingId(null);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to update category.');
        }
        finally {
            setSavingEdit(false);
        }
    };
    const handleConfirmDelete = async (cat) => {
        setError(null);
        setDeleting(true);
        try {
            await deleteCategory(cat.id);
            onNotify(`Deleted category "${cat.name}".`);
            setConfirmDeleteId(null);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to delete category.');
        }
        finally {
            setDeleting(false);
        }
    };
    return (_jsxs("div", { className: "space-y-8 max-w-4xl", children: [_jsxs("div", { children: [_jsx("h2", { className: "text-xl font-semibold text-slate-900", children: "Manage Categories" }), _jsx("p", { className: "text-sm text-slate-500 mt-1", children: "Organize your products into clear collections. Changes sync immediately to the customer storefront." })] }), error && (_jsx("div", { className: "p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800", children: error })), _jsxs("form", { onSubmit: handleCreate, className: "p-6 rounded-xl bg-white border border-slate-200 space-y-4", children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "Add New Category" }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-12 gap-4", children: [_jsxs("div", { className: "sm:col-span-5", children: [_jsxs("label", { htmlFor: "cat-name", className: "block text-xs font-medium text-slate-700 mb-1.5", children: ["Category Name ", _jsx("span", { className: "text-red-600", children: "*" })] }), _jsx("input", { id: "cat-name", type: "text", required: true, maxLength: SCHEMA_LIMITS.categoryNameMax, value: newName, onChange: (e) => setNewName(e.target.value), placeholder: "e.g., Lounge Chairs", className: "w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" })] }), _jsxs("div", { className: "sm:col-span-5", children: [_jsx("label", { htmlFor: "cat-desc", className: "block text-xs font-medium text-slate-700 mb-1.5", children: "Short Description (Optional)" }), _jsx("input", { id: "cat-desc", type: "text", maxLength: SCHEMA_LIMITS.categoryDescriptionMax, value: newDescription, onChange: (e) => setNewDescription(e.target.value), placeholder: "Brief note about this collection", className: "w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" })] }), _jsx("div", { className: "sm:col-span-2 flex items-end", children: _jsxs("button", { type: "submit", disabled: creating, className: "w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer", children: [_jsx(Plus, { className: "w-4 h-4", "aria-hidden": "true" }), creating ? 'Adding...' : 'Add'] }) })] })] }), _jsxs("div", { className: "bg-white border border-slate-200 rounded-xl overflow-hidden", children: [_jsxs("div", { className: "px-6 py-4 border-b border-slate-200 flex items-center justify-between", children: [_jsx("h3", { className: "text-sm font-semibold text-slate-900", children: "Existing Categories" }), _jsxs("span", { className: "text-xs font-mono text-slate-500 tabular-nums", children: [categories.length, " total"] })] }), categories.length === 0 ? (_jsx("div", { className: "p-10 text-center text-sm text-slate-500", children: "No categories yet. Add your first category above to begin organizing products." })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-left border-collapse", children: [_jsx("thead", { children: _jsxs("tr", { className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600", children: [_jsx("th", { className: "py-3 px-6", children: "Category Name" }), _jsx("th", { className: "py-3 px-4", children: "Description" }), _jsx("th", { className: "py-3 px-4 text-right", children: "Products" }), _jsx("th", { className: "py-3 px-6 text-right", children: "Actions" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100 text-sm", children: categories.map((cat) => {
                                        const isEditing = editingId === cat.id;
                                        const isConfirmingDelete = confirmDeleteId === cat.id;
                                        const count = getProductCount(cat.id);
                                        return (_jsxs("tr", { className: "hover:bg-slate-50/70", children: [_jsx("td", { className: "py-3.5 px-6 align-middle", children: isEditing ? (_jsx("input", { type: "text", maxLength: SCHEMA_LIMITS.categoryNameMax, value: editName, onChange: (e) => setEditName(e.target.value), className: "w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-slate-900" })) : (_jsxs("div", { children: [_jsx("p", { className: "font-medium text-slate-900", children: cat.name }), _jsxs("p", { className: "text-xs font-mono text-slate-400", children: ["/", cat.slug] })] })) }), _jsx("td", { className: "py-3.5 px-4 align-middle text-slate-600", children: isEditing ? (_jsx("input", { type: "text", maxLength: SCHEMA_LIMITS.categoryDescriptionMax, value: editDescription, onChange: (e) => setEditDescription(e.target.value), className: "w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-slate-900" })) : (_jsx("span", { className: "text-xs text-slate-500 line-clamp-1", children: cat.description || 'â€”' })) }), _jsx("td", { className: "py-3.5 px-4 align-middle text-right font-mono text-xs text-slate-700 tabular-nums", children: count }), _jsx("td", { className: "py-3.5 px-6 align-middle text-right whitespace-nowrap", children: isEditing ? (_jsxs("div", { className: "inline-flex items-center gap-1.5", children: [_jsxs("button", { type: "button", disabled: savingEdit, onClick: () => void handleSaveEdit(cat.id), className: "inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer", children: [_jsx(Check, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Save"] }), _jsxs("button", { type: "button", onClick: () => setEditingId(null), className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md cursor-pointer", children: [_jsx(X, { className: "w-3.5 h-3.5", "aria-hidden": "true" }), "Cancel"] })] })) : isConfirmingDelete ? (_jsxs("div", { className: "inline-flex items-center gap-2", children: [_jsx("span", { className: "text-xs text-red-700", children: count > 0 ? `${count} linked!` : 'Confirm?' }), _jsx("button", { type: "button", disabled: deleting, onClick: () => void handleConfirmDelete(cat), className: "px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer", children: "Delete" }), _jsx("button", { type: "button", onClick: () => setConfirmDeleteId(null), className: "px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-200 rounded-md cursor-pointer", children: "Cancel" })] })) : (_jsxs("div", { className: "inline-flex items-center gap-1", children: [_jsx("button", { type: "button", onClick: () => startEdit(cat), "aria-label": `Edit ${cat.name}`, className: "p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer", children: _jsx(Pencil, { className: "w-4 h-4", "aria-hidden": "true" }) }), _jsx("button", { type: "button", onClick: () => setConfirmDeleteId(cat.id), "aria-label": `Delete ${cat.name}`, className: "p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer", children: _jsx(Trash2, { className: "w-4 h-4", "aria-hidden": "true" }) })] })) })] }, cat.id));
                                    }) })] }) }))] })] }));
}
