# Security Specification — Kova Lounge Product Catalog

## 1. Data Invariants & Relationship Mapping

- **Master Source of Truth**:
  - `categories/{categoryId}` is the authoritative taxonomy collection. Public visitors may read categories; only verified administrators may create, update, or delete them.
  - `products/{productId}` references `categories/{categoryId}` via `categoryId`. A product cannot be created or reassigned to a non-existent category (`exists(/databases/$(database)/documents/categories/$(incoming().categoryId))`).
  - Public visibility boundary: Public visitors (unauthenticated or non-admin authenticated users) may ONLY read (`get` / `list`) products where `status == 'active'`. Inactive products are strictly inaccessible to non-admins.
  - `admins/{adminId}` stores private administrator registry entries (containing PII `email`). Access is strictly isolated to the matching verified UID or a verified administrator. Self-escalation is strictly forbidden.
  - Temporal & Ownership Integrity: `createdAt` and `updatedAt` must equal `request.time` on create; `createdAt` and `createdBy` are immutable on update, and `updatedAt` must equal `request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads

Every payload below MUST return `PERMISSION_DENIED`:

1. **Unauthenticated Product Creation**: Anonymous visitor attempts to `create` `/products/hack1`.
2. **Unverified Admin Email Spoof**: User with admin email `ahmadmehboob2692@gmail.com` but `email_verified: false` attempts to `create` a category.
3. **Self-Assigned Admin Escalation**: Standard signed-in user attempts to `create` `/admins/{theirUid}` with `role: 'admin'`.
4. **Public Read of Inactive Product**: Unauthenticated visitor attempts `get` or `list` on an `inactive` product.
5. **Shadow / Ghost Field Injection (Create)**: Verified admin attempts to create a product with an undeclared field `isSuperFeatured: true`.
6. **Shadow / Ghost Field Injection (Update)**: Verified admin attempts to update a product adding an undeclared field `internalDiscount: 99`.
7. **Orphaned Category Reference**: Verified admin attempts to create a product whose `categoryId` does not exist in `/categories`.
8. **ID Poisoning / Oversized Document ID**: Verified admin attempts to create `/products/invalid$id!with/junk` or an ID > 128 characters.
9. **Value Poisoning & Size Exhaustion**: Verified admin attempts to update product `status` to `'archived'` (not in enum) or `name` to a 500-character string.
10. **Array Overflow Poisoning**: Verified admin attempts to save a product with 0 images or 9 images (exceeding the 1–8 bound), or a non-string entry in `images`.
11. **Immutable Field Tampering**: Verified admin attempts to modify `createdAt` or `createdBy` during a product update, or forge a past `updatedAt` timestamp instead of `serverTimestamp()`.
12. **PII Blanket Read on Admins**: Non-admin signed-in user attempts `get` or `list` on `/admins/{otherAdminUid}` to scrape admin email addresses.
