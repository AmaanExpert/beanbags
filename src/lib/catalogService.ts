import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  SCHEMA_LIMITS,
  STUDIO_GALLERY_IMAGES,
  type Category,
  type Product,
  type ProductStatus,
} from '../types';

function toDate(val: unknown): Date | null {
  if (val instanceof Timestamp) {
    return val.toDate();
  }
  return null;
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SCHEMA_LIMITS.categorySlugMax);
  return cleaned || 'category';
}

export function generateSafeId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}

export function isValidAllowedImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > SCHEMA_LIMITS.productImageUrlMax) {
    return false;
  }
  return trimmed.startsWith('https://') || trimmed.startsWith('/src/assets/images/');
}

function mapCategory(id: string, data: Record<string, unknown>): Category {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : '',
    slug: typeof data.slug === 'string' ? data.slug : '',
    description: typeof data.description === 'string' ? data.description : '',
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapProduct(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : '',
    description: typeof data.description === 'string' ? data.description : '',
    categoryId: typeof data.categoryId === 'string' ? data.categoryId : '',
    categoryName: typeof data.categoryName === 'string' ? data.categoryName : '',
    images: Array.isArray(data.images)
      ? data.images.filter((item): item is string => typeof item === 'string')
      : [],
    details: typeof data.details === 'string' ? data.details : '',
    specs: Array.isArray(data.specs)
      ? data.specs.filter((item): item is string => typeof item === 'string')
      : [],
    status: data.status === 'inactive' ? 'inactive' : 'active',
    featured: Boolean(data.featured),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

// ============================================================================
// Admin Authorization Verification
// ============================================================================

export async function verifyAdminAccess(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified) {
    return false;
  }
  if (email && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

// ============================================================================
// Realtime Subscriptions
// ============================================================================

export function subscribeCategories(
  onData: (categories: Category[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'categories';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapCategory(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Public catalog listener: strictly queries `status == 'active'` to satisfy
 * Firestore security rules (public visitors can never read inactive products).
 */
export function subscribePublicProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'products';
  const q = query(collection(db, path), where('status', '==', 'active'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapProduct(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Admin catalog listener: fetches all products (active + inactive).
 * Must ONLY be attached after admin authentication is verified.
 */
export function subscribeAdminProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'products';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapProduct(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

// ============================================================================
// Category Mutations (Admin Only)
// ============================================================================

export interface CategoryInput {
  name: string;
  description?: string;
}

export async function createCategory(input: CategoryInput, uid: string): Promise<string> {
  const name = input.name.trim().slice(0, SCHEMA_LIMITS.categoryNameMax);
  if (!name) {
    throw new Error('Category name is required.');
  }
  const slug = slugify(name);
  const description = (input.description ?? '').trim().slice(0, SCHEMA_LIMITS.categoryDescriptionMax);
  const categoryId = generateSafeId('cat');
  const path = `categories/${categoryId}`;

  const payload: Record<string, unknown> = {
    name,
    slug,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (description) {
    payload.description = description;
  }

  try {
    await setDoc(doc(db, 'categories', categoryId), payload);
    return categoryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  categoryId: string,
  input: CategoryInput,
  relatedProducts: Product[]
): Promise<void> {
  const name = input.name.trim().slice(0, SCHEMA_LIMITS.categoryNameMax);
  if (!name) {
    throw new Error('Category name is required.');
  }
  const slug = slugify(name);
  const description = (input.description ?? '').trim().slice(0, SCHEMA_LIMITS.categoryDescriptionMax);
  const path = `categories/${categoryId}`;

  try {
    await updateDoc(doc(db, 'categories', categoryId), {
      name,
      slug,
      description,
      updatedAt: serverTimestamp(),
    });

    // Keep denormalized categoryName synchronized on existing products in this category
    const affected = relatedProducts.filter(
      (p) => p.categoryId === categoryId && p.categoryName !== name
    );
    await Promise.all(
      affected.map((p) =>
        updateDoc(doc(db, 'products', p.id), {
          categoryName: name,
          updatedAt: serverTimestamp(),
        })
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Product Mutations (Admin Only)
// ============================================================================

export interface ProductInput {
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  images: string[];
  details?: string;
  specs?: string[];
  status: ProductStatus;
  featured: boolean;
}

function sanitizeProductPayload(input: ProductInput) {
  const name = input.name.trim().slice(0, SCHEMA_LIMITS.productNameMax);
  const description = input.description.trim().slice(0, SCHEMA_LIMITS.productDescriptionMax);
  const categoryId = input.categoryId.trim();
  const categoryName = input.categoryName.trim().slice(0, SCHEMA_LIMITS.categoryNameMax);
  const images = input.images
    .map((u) => u.trim())
    .filter(isValidAllowedImageUrl)
    .slice(0, SCHEMA_LIMITS.productMaxImages);
  const details = (input.details ?? '').trim().slice(0, SCHEMA_LIMITS.productDetailsMax);
  const specs = (input.specs ?? [])
    .map((s) => s.trim().slice(0, SCHEMA_LIMITS.productSpecLineMax))
    .filter(Boolean)
    .slice(0, SCHEMA_LIMITS.productMaxSpecs);

  if (!name) throw new Error('Product name is required.');
  if (!description) throw new Error('Product description is required.');
  if (!categoryId || !SCHEMA_LIMITS.idRegex.test(categoryId)) {
    throw new Error('Please select a valid product category.');
  }
  if (!categoryName) throw new Error('Category name is missing.');
  if (images.length === 0) {
    throw new Error('Please upload or select at least one valid product image.');
  }

  return {
    name,
    description,
    categoryId,
    categoryName,
    images,
    details,
    specs,
    status: input.status === 'inactive' ? 'inactive' : 'active',
    featured: Boolean(input.featured),
  };
}

export async function createProduct(input: ProductInput, uid: string): Promise<string> {
  const clean = sanitizeProductPayload(input);
  const productId = generateSafeId('prod');
  const path = `products/${productId}`;

  const payload: Record<string, unknown> = {
    name: clean.name,
    description: clean.description,
    categoryId: clean.categoryId,
    categoryName: clean.categoryName,
    images: clean.images,
    details: clean.details,
    specs: clean.specs,
    status: clean.status,
    featured: clean.featured,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', productId), payload);
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(productId: string, input: ProductInput): Promise<void> {
  const clean = sanitizeProductPayload(input);
  const path = `products/${productId}`;

  try {
    await updateDoc(doc(db, 'products', productId), {
      name: clean.name,
      description: clean.description,
      categoryId: clean.categoryId,
      categoryName: clean.categoryName,
      images: clean.images,
      details: clean.details,
      specs: clean.specs,
      status: clean.status,
      featured: clean.featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProductStatus(
  productId: string,
  status: ProductStatus
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProductFeatured(
  productId: string,
  featured: boolean
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Firebase Storage Image Upload
// ============================================================================

export function uploadProductImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Only image files (JPG, PNG, WebP) can be uploaded.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image size must be under 5 MB.'));
      return;
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const storageRef = ref(storage, `products/${Date.now()}_${safeFileName}`);
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        const storageConsoleUrl =
          'https://console.firebase.google.com/project/thematic-lore-xp497/storage';
        let message =
          error.message || 'Image upload failed. Please check Firebase Storage configuration.';
        if (
          error.code === 'storage/unauthorized' ||
          error.code === 'storage/retry-limit-exceeded' ||
          error.code === 'storage/unknown'
        ) {
          message = `Firebase Storage could not accept this upload (${error.code}). Enable Firebase Storage and publish storage.rules at ${storageConsoleUrl} (see the Setup & Rules tab), or attach an image right now using an HTTPS URL or Studio Gallery.`;
        }
        reject(new Error(message));
      },
      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Failed to retrieve uploaded image URL.'));
        }
      }
    );
  });
}

// ============================================================================
// One-Click Starter Catalog Seeder (Admin Utility -> writes real Firestore docs)
// ============================================================================

export async function seedStarterCatalog(uid: string): Promise<{
  categoriesCreated: number;
  productsCreated: number;
}> {
  const starterCategories = [
    {
      id: 'cat_lounge_chairs',
      name: 'Lounge Chairs',
      slug: 'lounge-chairs',
      description: 'Deep-seated sculptural bean bag chairs engineered for daily living rooms.',
    },
    {
      id: 'cat_floor_sofas',
      name: 'Floor Sofas',
      slug: 'floor-sofas',
      description: 'Low-profile structured loungers with ergonomic back support.',
    },
    {
      id: 'cat_poufs_ottomans',
      name: 'Poufs & Ottomans',
      slug: 'poufs-ottomans',
      description: 'Versatile companion footrests and accent floor seating.',
    },
    {
      id: 'cat_outdoor_seating',
      name: 'Outdoor Seating',
      slug: 'outdoor-seating',
      description: 'Weather-resistant performance canvas daybeds for terraces and patios.',
    },
  ];

  // Step 1: Create categories first so exists(/categories/{id}) passes for all products
  for (const cat of starterCategories) {
    const path = `categories/${cat.id}`;
    try {
      const refDoc = doc(db, 'categories', cat.id);
      const existingSnap = await getDoc(refDoc);
      if (!existingSnap.exists()) {
        await setDoc(refDoc, {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  // Step 2: Create 5 flagship products linked to those real categories
  const starterProducts = [
    {
      id: 'prod_solis_cloud_boucle',
      name: 'Solis Cloud Bouclé Lounger',
      description:
        'An oversized sculptural bean bag upholstered in heavyweight ivory Italian-weave bouclé. Tailored internal chambers distribute virgin micro-beads evenly so the silhouette cradles your posture without collapsing.',
      categoryId: 'cat_lounge_chairs',
      categoryName: 'Lounge Chairs',
      images: [STUDIO_GALLERY_IMAGES[0].url],
      details:
        'Includes a removable, dry-cleanable outer cover with concealed YKK safety zipper and an inner mesh liner for effortless bead top-ups. Made to order in 5–7 business days.',
      specs: [
        'Dimensions: 108 × 98 × 76 cm',
        'Fabric: 620 GSM Heavyweight Bouclé (Ivory)',
        'Fill: High-Density Virgin EPS Micro-Beads + Shredded Memory Foam Blend',
        'Cover Care: Removable cover, gentle cold wash or dry clean',
        'Weight Capacity: Up to 135 kg',
      ],
      status: 'active' as const,
      featured: true,
    },
    {
      id: 'prod_verona_olive_corduroy',
      name: 'Verona Wide-Wale Corduroy Chair',
      description:
        'Structured teardrop bean bag crafted from plush forest-olive 8-wale cotton corduroy with a stitched leather grab handle. Built for reading corners, bedrooms, and relaxed studio lounges.',
      categoryId: 'cat_lounge_chairs',
      categoryName: 'Lounge Chairs',
      images: [STUDIO_GALLERY_IMAGES[1].url],
      details:
        'Double-stitched French seams reinforce high-tension zones for years of daily use. Custom color swatches are available on request via WhatsApp.',
      specs: [
        'Dimensions: 92 × 92 × 104 cm',
        'Fabric: 100% Cotton Wide-Wale Corduroy (Forest Olive)',
        'Fill: 320L High-Resilience Virgin EPS Beads',
        'Handle: Vegetable-tanned top carry loop',
        'Cover Care: Machine washable removable outer shell',
      ],
      status: 'active' as const,
      featured: true,
    },
    {
      id: 'prod_nord_slate_floor_sofa',
      name: 'Nord Slate Architectural Floor Sofa',
      description:
        'A contemporary low-profile floor lounger combining crisp tailored piping with supportive multi-density bean-and-foam internals. Designed to anchor modern media rooms and minimalist apartments.',
      categoryId: 'cat_floor_sofas',
      categoryName: 'Floor Sofas',
      images: [STUDIO_GALLERY_IMAGES[2].url],
      details:
        'Modular footprint allows two or three units to sit flush side-by-side as a custom sectional floor sofa. Non-slip woven base protects hardwood and stone floors.',
      specs: [
        'Dimensions: 100 × 96 × 68 cm (Seat height 34 cm)',
        'Fabric: Textured Belgian-Blend Woven Linen (Charcoal Slate)',
        'Structure: Internal baffled foam core + adaptive bead chambers',
        'Base: Reinforced anti-slip matte canvas',
        'Assembly: Delivered pre-filled and ready to lounge',
      ],
      status: 'active' as const,
      featured: true,
    },
    {
      id: 'prod_dune_linen_pouf_set',
      name: 'Dune Woven Linen Pouf & Ottoman',
      description:
        'Compact round soft-seating ottoman upholstered in warm sand-toned slub linen. Ideal as a matching footrest for lounge chairs or flexible extra seating for guests.',
      categoryId: 'cat_poufs_ottomans',
      categoryName: 'Poufs & Ottomans',
      images: [STUDIO_GALLERY_IMAGES[3].url],
      details:
        'Available individually or as a nested two-piece studio pair (Small 50 cm & Large 65 cm diameter). Lightweight enough to move room to room effortlessly.',
      specs: [
        'Dimensions: 65 cm Diameter × 38 cm Height',
        'Fabric: Natural Sand Slub Linen Blend',
        'Fill: Firm High-Density EPS Bead Core',
        'Weight: 3.4 kg (easy single-hand carry)',
        'Finish: Tailored circular top piping',
      ],
      status: 'active' as const,
      featured: false,
    },
    {
      id: 'prod_terrace_clay_daybed',
      name: 'Terrace Rust-Clay Outdoor Daybed',
      description:
        'Full-length architectural chaise bean bag engineered in UV-stabilized, water-repellent performance canvas. Built to transition seamlessly between sunlit patios, rooftops, and poolside decks.',
      categoryId: 'cat_outdoor_seating',
      categoryName: 'Outdoor Seating',
      images: [STUDIO_GALLERY_IMAGES[4].url],
      details:
        'Solution-dyed acrylic canvas resists fading, moisture, and stains. Simply wipe clean with mild soap and water after outdoor gatherings.',
      specs: [
        'Dimensions: 172 × 84 × 66 cm',
        'Fabric: Weatherproof UV-Protected Performance Canvas (Rust Clay)',
        'Water Resistance: Repellent outer shell with breathable drain mesh base',
        'Fill: Moisture-resistant closed-cell EPS beads',
        'Recommended Use: Patio, balcony, poolside, and indoor sunrooms',
      ],
      status: 'active' as const,
      featured: true,
    },
  ];

  for (const prod of starterProducts) {
    const path = `products/${prod.id}`;
    try {
      await setDoc(doc(db, 'products', prod.id), {
        name: prod.name,
        description: prod.description,
        categoryId: prod.categoryId,
        categoryName: prod.categoryName,
        images: prod.images,
        details: prod.details,
        specs: prod.specs,
        status: prod.status,
        featured: prod.featured,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return {
    categoriesCreated: starterCategories.length,
    productsCreated: starterProducts.length,
  };
}
