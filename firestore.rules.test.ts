/**
 * Payload-First Security Rule Verification Suite (Dirty Dozen Specification)
 *
 * Documents and verifies all 12 adversarial payloads against firestore.rules.
 * Can be executed against the Firebase Emulator Suite with @firebase/rules-unit-testing.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'unverified_admin' | 'standard_user' | 'verified_admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Product Creation',
    actor: 'anonymous',
    operation: 'create',
    path: '/products/prod_unauth_1',
    payload: {
      name: 'Injected Bean Bag',
      description: 'Unauthorized create attempt',
      categoryId: 'cat_lounge',
      categoryName: 'Lounge Chairs',
      images: ['https://example.com/bag.jpg'],
      status: 'active',
      featured: false,
      createdBy: 'anon',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedUser() && isAdmin() on /products create',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    actor: 'unverified_admin',
    operation: 'create',
    path: '/categories/cat_spoof',
    payload: {
      name: 'Spoofed Category',
      slug: 'spoofed-category',
      createdBy: 'spoof_uid',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'request.auth.token.email_verified == true in isBootstrapAdmin() & isVerifiedUser()',
  },
  {
    id: 3,
    name: 'Self-Assigned Admin Escalation',
    actor: 'standard_user',
    operation: 'create',
    path: '/admins/standard_uid',
    payload: {
      email: 'attacker@example.com',
      role: 'admin',
      createdBy: 'standard_uid',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin() required on /admins create',
  },
  {
    id: 4,
    name: 'Public Read of Inactive Product',
    actor: 'anonymous',
    operation: 'get',
    path: '/products/prod_draft_1',
    expected: 'PERMISSION_DENIED',
    enforcedBy: "existing().status == 'active' || isAdmin()",
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Create',
    actor: 'verified_admin',
    operation: 'create',
    path: '/products/prod_shadow_1',
    payload: {
      name: 'Cloud Lounger',
      description: 'Valid desc',
      categoryId: 'cat_lounge',
      categoryName: 'Lounge Chairs',
      images: ['https://example.com/a.jpg'],
      status: 'active',
      featured: true,
      isSuperFeatured: true,
      createdBy: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly(...) in isValidProduct()',
  },
  {
    id: 6,
    name: 'Shadow Field Injection on Update',
    actor: 'verified_admin',
    operation: 'update',
    path: '/products/prod_existing_1',
    payload: {
      internalDiscount: 99,
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidProduct(incoming()) && affectedKeys().hasOnly(...)',
  },
  {
    id: 7,
    name: 'Orphaned Category Reference',
    actor: 'verified_admin',
    operation: 'create',
    path: '/products/prod_orphan_1',
    payload: {
      name: 'Orphan Bean Bag',
      description: 'Points to nonexistent category',
      categoryId: 'cat_does_not_exist',
      categoryName: 'Ghost',
      images: ['https://example.com/a.jpg'],
      status: 'active',
      featured: false,
      createdBy: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'exists(/databases/$(database)/documents/categories/$(incoming().categoryId))',
  },
  {
    id: 8,
    name: 'ID Poisoning with Invalid Characters',
    actor: 'verified_admin',
    operation: 'create',
    path: '/products/bad$id!payload',
    payload: {
      name: 'Bad ID Item',
      description: 'Invalid path ID',
      categoryId: 'cat_lounge',
      categoryName: 'Lounge Chairs',
      images: ['https://example.com/a.jpg'],
      status: 'active',
      featured: false,
      createdBy: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(productId) regex ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 9,
    name: 'Value Poisoning and Size Exhaustion',
    actor: 'verified_admin',
    operation: 'update',
    path: '/products/prod_existing_1',
    payload: {
      status: 'archived',
      name: 'X'.repeat(500),
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: "isValidProduct(incoming()) enum ['active','inactive'] and name.size() <= 140",
  },
  {
    id: 10,
    name: 'Image Array Overflow Poisoning',
    actor: 'verified_admin',
    operation: 'create',
    path: '/products/prod_img_overflow',
    payload: {
      name: 'Too Many Photos',
      description: 'Exceeds max 8 images',
      categoryId: 'cat_lounge',
      categoryName: 'Lounge Chairs',
      images: Array.from({ length: 9 }, (_, i) => `https://example.com/${i}.jpg`),
      status: 'active',
      featured: false,
      createdBy: 'admin_uid',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidImages(data.images) enforces size >= 1 && size <= 8',
  },
  {
    id: 11,
    name: 'Immutable Field and Timestamp Tampering',
    actor: 'verified_admin',
    operation: 'update',
    path: '/products/prod_existing_1',
    payload: {
      createdBy: 'hijacked_uid',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdBy == existing().createdBy && incoming().createdAt == existing().createdAt && incoming().updatedAt == request.time',
  },
  {
    id: 12,
    name: 'PII Blanket Read on Admins Collection',
    actor: 'standard_user',
    operation: 'get',
    path: '/admins/other_admin_uid',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'PII isolation: request.auth.uid == adminId || isAdmin()',
  },
];
