'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { extractGoogleDriveFileId, toGoogleDriveFallbackUrl, } from '../lib/googleDrive';
export function SafeImage({ src, alt, className = '', fallbackLabel, loading = 'lazy', }) {
    const [activeSrc, setActiveSrc] = useState(src);
    const [triedDriveFallback, setTriedDriveFallback] = useState(false);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        setActiveSrc(src);
        setTriedDriveFallback(false);
        setFailed(false);
    }, [src]);
    const handleImageError = () => {
        if (activeSrc && !triedDriveFallback) {
            const driveId = extractGoogleDriveFileId(activeSrc);
            if (driveId) {
                const fallback = toGoogleDriveFallbackUrl(driveId);
                if (fallback !== activeSrc) {
                    setTriedDriveFallback(true);
                    setActiveSrc(fallback);
                    return;
                }
            }
        }
        setFailed(true);
    };
    if (!activeSrc || failed) {
        return (_jsxs("div", { className: `flex flex-col items-center justify-center bg-[#EFEFED] text-[#6B7280] select-none p-6 text-center ${className}`, role: "img", "aria-label": alt, children: [_jsx(ImageOff, { className: "w-6 h-6 mb-2 opacity-60", "aria-hidden": "true" }), _jsx("span", { className: "text-xs font-medium tracking-wide max-w-[180px] truncate", children: fallbackLabel || alt })] }));
    }
    return (_jsx("img", { src: activeSrc, alt: alt, loading: loading, referrerPolicy: "no-referrer", onError: handleImageError, className: className }));
}
