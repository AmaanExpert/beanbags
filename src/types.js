// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
    categoryNameMax: 80,
    categorySlugMax: 90,
    categoryDescriptionMax: 300,
    productNameMax: 140,
    productDescriptionMax: 2000,
    productDetailsMax: 2000,
    productMaxImages: 8,
    productImageUrlMax: 2048,
    productMaxSpecs: 12,
    productSpecLineMax: 200,
    idRegex: /^[a-zA-Z0-9_-]+$/,
    slugRegex: /^[a-z0-9-]+$/,
};
export const WHATSAPP_CONFIG = {
    localNumber: '03057786009',
    internationalNumber: '923057786009',
    baseUrl: 'https://wa.me/923057786009',
};
export const BOOTSTRAP_ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').toLowerCase();
export const HERO_IMAGE_PATH = '/assets/images/hero_lounge_living_1796391641315.jpg';
export const STUDIO_GALLERY_IMAGES = [
    {
        label: 'Cloud Bouclé Lounger (Ivory)',
        url: '/assets/images/product_cloud_boucle_1796391641509.jpg',
        categoryHint: 'Lounge Chairs',
    },
    {
        label: 'Wide-Wale Corduroy Chair (Forest Olive)',
        url: '/assets/images/product_olive_corduroy_1796391641830.jpg',
        categoryHint: 'Classic Bean Bags',
    },
    {
        label: 'Architectural Floor Sofa (Charcoal Slate)',
        url: '/assets/images/product_slate_lounger_1796391643357.jpg',
        categoryHint: 'Floor Sofas',
    },
    {
        label: 'Woven Linen Pouf Duo (Warm Sand)',
        url: '/assets/images/product_sand_ottoman_1796391643257.jpg',
        categoryHint: 'Poufs & Ottomans',
    },
    {
        label: 'Performance Canvas Daybed (Rust Clay)',
        url: '/assets/images/product_clay_outdoor_1796391644119.jpg',
        categoryHint: 'Outdoor Seating',
    },
];
