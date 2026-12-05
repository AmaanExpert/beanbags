'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, } from 'firebase/auth';
import { ArrowLeft, Eye, EyeOff, LogOut } from 'lucide-react';
import { auth } from '../../lib/firebase';
const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.toLowerCase();
const inputClass = 'w-full rounded-lg border border-[#DCDCD7] bg-white px-4 py-3 text-sm text-[#141619] outline-none focus:border-[#14532D]';
function friendlyError(err) {
    const code = err?.code;
    switch (code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
        case 'auth/invalid-email':
            return 'Wrong email or password';
        case 'auth/too-many-requests':
            return 'Too many attempts. Please wait a few minutes and try again.';
        case 'auth/network-request-failed':
            return 'Cannot reach the server. Check your internet connection.';
        case 'auth/operation-not-allowed':
            return 'Email/password sign-in is not enabled in the Firebase console.';
        default:
            return err instanceof Error ? err.message : 'Something went wrong';
    }
}
export function AdminLogin({ user, isUnauthorized, onNavigateStorefront, }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [loading, setLoading] = useState(false);
    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setInfo('');
        setLoading(true);
        if (!ADMIN_EMAIL || email.trim().toLowerCase() !== ADMIN_EMAIL) {
            setError('This email is not allowed to log in to the admin.');
            return;
        }
        try {
            const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
            // The Firestore rules only trust verified emails, so ask for verification first
            if (!cred.user.emailVerified) {
                await sendEmailVerification(cred.user);
                await signOut(auth);
                setInfo('Please verify your email first. We sent you a link. Click it, then log in again.');
            }
        }
        catch (err) {
            setError(friendlyError(err));
        }
        finally {
            setLoading(false);
        }
    }
    async function handleForgotPassword() {
        setError('');
        setInfo('');
        if (!email.trim()) {
            setError('Type your email above first, then click "Forgot password?".');
            return;
        }
        try {
            await sendPasswordResetEmail(auth, email.trim());
        }
        catch {
            // same answer whether the email exists or not
        }
        setInfo('If this email is registered, a reset link has been sent.');
    }
    return (_jsxs("div", { className: "min-h-screen flex flex-col bg-[#FAF9F7] text-[#141619]", children: [_jsx("header", { className: "h-16 bg-[#FAF9F7]/95 border-b border-[#E6E6E2]", children: _jsxs("div", { className: "max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8", children: [_jsx("button", { type: "button", onClick: onNavigateStorefront, className: "font-display text-xl font-semibold tracking-tight text-[#141619] whitespace-nowrap shrink-0 cursor-pointer", children: "Kova Lounge" }), _jsxs("button", { type: "button", onClick: onNavigateStorefront, className: "inline-flex items-center gap-2 text-sm font-medium text-[#525866] hover:text-[#141619] transition-colors cursor-pointer", children: [_jsx(ArrowLeft, { className: "w-4 h-4", "aria-hidden": "true" }), "Return to Storefront"] })] }) }), _jsx("main", { className: "flex-1 flex items-center justify-center px-4 py-12", children: _jsx("div", { className: "w-full max-w-md rounded-2xl border border-[#E6E6E2] bg-white p-8", children: isUnauthorized && user ? (_jsxs(_Fragment, { children: [_jsx("p", { className: "text-xs font-medium text-[#525866] tracking-wide mb-2", children: "Admin console" }), _jsx("h1", { className: "font-display text-3xl font-medium tracking-tight", children: "Administrator access required" }), _jsxs("p", { className: "mt-3 text-base text-[#4A505C] leading-relaxed", children: ["You are signed in as ", _jsx("span", { className: "font-semibold text-[#141619]", children: user.email }), ", which is not allowed to manage this catalog."] }), _jsxs("div", { className: "mt-6 flex flex-col gap-3", children: [_jsxs("button", { type: "button", onClick: () => signOut(auth), className: "w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors cursor-pointer", children: [_jsx(LogOut, { className: "w-4 h-4", "aria-hidden": "true" }), "Sign out"] }), _jsx("button", { type: "button", onClick: onNavigateStorefront, className: "w-full px-5 py-3.5 text-sm font-medium text-[#141619] bg-white hover:bg-[#F2F1EE] border border-[#DCDCD7] rounded-lg transition-colors cursor-pointer", children: "Back to the store" })] })] })) : (_jsxs(_Fragment, { children: [_jsx("p", { className: "text-xs font-medium text-[#525866] tracking-wide mb-2", children: "Admin console" }), _jsx("h1", { className: "font-display text-3xl font-medium tracking-tight", children: "Welcome back" }), _jsx("p", { className: "mt-2 text-base text-[#4A505C]", children: "Log in to manage products and categories." }), _jsxs("form", { onSubmit: handleSubmit, className: "mt-6 space-y-4", children: [_jsxs("div", { children: [_jsx("label", { htmlFor: "admin-email", className: "mb-1.5 block text-sm font-medium", children: "Email" }), _jsx("input", { id: "admin-email", type: "email", required: true, autoComplete: "email", value: email, onChange: (e) => setEmail(e.target.value), placeholder: "you@example.com", className: inputClass })] }), _jsxs("div", { children: [_jsx("label", { htmlFor: "admin-password", className: "mb-1.5 block text-sm font-medium", children: "Password" }), _jsxs("div", { className: "relative", children: [_jsx("input", { id: "admin-password", type: showPassword ? 'text' : 'password', required: true, autoComplete: "current-password", value: password, onChange: (e) => setPassword(e.target.value), placeholder: "Your password", className: inputClass + ' pr-12' }), _jsx("button", { type: "button", onClick: () => setShowPassword(!showPassword), "aria-label": showPassword ? 'Hide password' : 'Show password', className: "absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer text-[#525866] hover:text-[#14532D]", children: showPassword ? (_jsx(EyeOff, { className: "w-5 h-5", "aria-hidden": "true" })) : (_jsx(Eye, { className: "w-5 h-5", "aria-hidden": "true" })) })] }), _jsx("div", { className: "mt-1.5 text-right", children: _jsx("button", { type: "button", onClick: handleForgotPassword, className: "text-sm font-medium text-[#14532D] hover:underline cursor-pointer", children: "Forgot password?" }) })] }), error && (_jsx("p", { className: "rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700", children: error })), info && (_jsx("p", { className: "rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800", children: info })), _jsx("button", { type: "submit", disabled: loading, className: "w-full px-6 py-3.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer", children: loading ? 'Logging in...' : 'Log in' })] })] })) }) }), _jsx("p", { className: "text-center text-xs text-[#525866] pb-6", children: "Protected by Firebase Authentication & Firestore Security Rules" })] }));
}
