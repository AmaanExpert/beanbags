import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Cloud,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  SCHEMA_LIMITS,
  STUDIO_GALLERY_IMAGES,
  type Category,
  type Product,
  type ProductStatus,
} from '../../types';
import {
  createCategory,
  createProduct,
  isValidAllowedImageUrl,
  updateProduct,
  uploadProductImage,
} from '../../lib/catalogService';
import {
  getImageSourceLabel,
  parseGoogleDriveImageUrl,
} from '../../lib/googleDrive';
import { SafeImage } from '../SafeImage';

interface ProductFormProps {
  adminUid: string;
  categories: Category[];
  editingProduct: Product | null;
  onSaved: (message: string) => void;
  onCancel: () => void;
  onGoToCategories: () => void;
}

export function ProductForm({
  adminUid,
  categories,
  editingProduct,
  onSaved,
  onCancel,
  onGoToCategories,
}: ProductFormProps) {
  const [name, setName] = useState(editingProduct?.name ?? '');
  const [description, setDescription] = useState(editingProduct?.description ?? '');
  const [categoryId, setCategoryId] = useState(
    editingProduct?.categoryId ?? categories[0]?.id ?? ''
  );
  const [images, setImages] = useState<string[]>(editingProduct?.images ?? []);
  const [details, setDetails] = useState(editingProduct?.details ?? '');
  const [specs, setSpecs] = useState<string[]>(
    editingProduct?.specs && editingProduct.specs.length > 0 ? editingProduct.specs : ['']
  );
  const [status, setStatus] = useState<ProductStatus>(editingProduct?.status ?? 'active');
  const [featured, setFeatured] = useState<boolean>(editingProduct?.featured ?? false);

  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showStudioPicker, setShowStudioPicker] = useState(false);
  const [showDrivePanel, setShowDrivePanel] = useState(false);
  const [driveLinkInput, setDriveLinkInput] = useState('');
  const [drivePreviewUrl, setDrivePreviewUrl] = useState<string | null>(null);
  const [driveFallbackUrl, setDriveFallbackUrl] = useState<string | null>(null);
  const [driveFileId, setDriveFileId] = useState<string | null>(null);
  const [drivePreviewState, setDrivePreviewState] = useState<
    'idle' | 'loading' | 'loaded' | 'error'
  >('idle');
  const [driveError, setDriveError] = useState<string | null>(null);
  const [usedDriveFallback, setUsedDriveFallback] = useState(false);

  const [uploadingCount, setUploadingCount] = useState(0);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [showQuickCat, setShowQuickCat] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const handleQuickCreateCategory = async () => {
    if (!quickCatName.trim()) return;
    setFormError(null);
    setCreatingCat(true);
    try {
      const newId = await createCategory({ name: quickCatName.trim() }, adminUid);
      setCategoryId(newId);
      setQuickCatName('');
      setShowQuickCat(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const remainingSlots = SCHEMA_LIMITS.productMaxImages - images.length;
    if (remainingSlots <= 0) {
      setUploadError(`You can attach up to ${SCHEMA_LIMITS.productMaxImages} images per product.`);
      return;
    }

    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    setUploadingCount(selectedFiles.length);
    setUploadProgress(5);

    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      try {
        const url = await uploadProductImage(file, (pct) => {
          const overall = Math.round(((i + pct / 100) / selectedFiles.length) * 100);
          setUploadProgress(overall);
        });
        uploadedUrls.push(url);
      } catch (err) {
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
    if (!trimmed) return;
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

  const handleAddStudioImage = (url: string) => {
    setUploadError(null);
    if (images.includes(url)) return;
    if (images.length >= SCHEMA_LIMITS.productMaxImages) {
      setUploadError(`Maximum ${SCHEMA_LIMITS.productMaxImages} images allowed.`);
      return;
    }
    setImages((prev) => [...prev, url]);
  };

  const handleDriveLinkChange = (value: string) => {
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
    setDriveError(
      'Unable to load this Google Drive image. Make sure the file is an image and sharing is set to "Anyone with the link – Viewer" in Google Drive.'
    );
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

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      next.unshift(chosen);
      return next;
    });
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSpecChange = (index: number, value: string) => {
    setSpecs((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleAddSpecRow = () => {
    if (specs.length >= SCHEMA_LIMITS.productMaxSpecs) return;
    setSpecs((prev) => [...prev, '']);
  };

  const handleRemoveSpecRow = (index: number) => {
    setSpecs((prev) => (prev.length <= 1 ? [''] : prev.filter((_, i) => i !== index)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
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
      } else {
        await createProduct(payload, adminUid);
        onSaved(`Added "${payload.name}" to the catalog.`);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Active products appear immediately on your public customer catalog.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploadingCount > 0 || categories.length === 0}
            className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-amber-900">No categories created yet</p>
              <p className="text-xs text-amber-800 mt-0.5">
                Create at least one product category first so this product can be organized on the storefront.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToCategories}
            className="px-4 py-2 text-xs font-semibold text-amber-950 bg-amber-200 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Create Category
          </button>
        </div>
      )}

      {formError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {formError}
        </div>
      )}

      {/* Basic Details */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7">
          <label htmlFor="prod-name" className="block text-sm font-medium text-slate-800 mb-1.5">
            Product Name <span className="text-red-600">*</span>
          </label>
          <input
            id="prod-name"
            type="text"
            required
            maxLength={SCHEMA_LIMITS.productNameMax}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Solis Cloud Bouclé Lounger"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
          />
          <p className="text-[11px] text-slate-400 mt-1 text-right font-mono tabular-nums">
            {name.length}/{SCHEMA_LIMITS.productNameMax}
          </p>
        </div>

        <div className="md:col-span-5">
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="prod-category"
              className="block text-sm font-medium text-slate-800"
            >
              Product Category <span className="text-red-600">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowQuickCat((v) => !v)}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              {showQuickCat ? 'Close' : '+ New Category'}
            </button>
          </div>
          <select
            id="prod-category"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
          >
            {categories.length === 0 ? (
              <option value="">Create a category first</option>
            ) : (
              categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            )}
          </select>

          {(showQuickCat || categories.length === 0) && (
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.categoryNameMax}
                value={quickCatName}
                onChange={(e) => setQuickCatName(e.target.value)}
                placeholder="New category name (e.g. Lounge Chairs)"
                className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              />
              <button
                type="button"
                disabled={creatingCat || !quickCatName.trim()}
                onClick={() => void handleQuickCreateCategory()}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {creatingCat ? 'Creating...' : 'Create'}
              </button>
            </div>
          )}
        </div>

        <div className="md:col-span-12">
          <label
            htmlFor="prod-description"
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Product Description <span className="text-red-600">*</span>
          </label>
          <textarea
            id="prod-description"
            required
            rows={4}
            maxLength={SCHEMA_LIMITS.productDescriptionMax}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe fabric feel, silhouette, filling support, and ideal spaces..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
          />
          <p className="text-[11px] text-slate-400 mt-1 text-right font-mono tabular-nums">
            {description.length}/{SCHEMA_LIMITS.productDescriptionMax}
          </p>
        </div>
      </div>

      {/* Product Images (Upload from Gallery + Studio Gallery + Google Drive Link) */}
      <div className="pt-6 border-t border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Product Images <span className="text-red-600">*</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose up to {SCHEMA_LIMITS.productMaxImages} images via File Upload, Studio Gallery, or Google Drive Image Link.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {images.length}/{SCHEMA_LIMITS.productMaxImages} images
          </span>
        </div>

        {/* Image Source Controls (All 3 Options Available Independently) */}
        <div className="p-5 border border-dashed border-slate-300 rounded-xl bg-slate-50/70">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                <Upload className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Add Product Photos
                </p>
                <p className="text-xs text-slate-500">
                  Upload from device (Firebase Storage), select from Studio Gallery, or link from Google Drive
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Option 1: Upload from Gallery / Choose File (Firebase Storage) */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => void handleFileUpload(e.target.files)}
                className="hidden"
                id="product-image-upload"
              />
              <label
                htmlFor="product-image-upload"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                {uploadingCount > 0 ? `Uploading (${uploadProgress}%)` : 'Choose Files'}
              </label>

              {/* Option 2: Studio Gallery */}
              <button
                type="button"
                onClick={() => setShowStudioPicker((v) => !v)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  showStudioPicker
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-100'
                }`}
              >
                {showStudioPicker ? 'Hide Studio Gallery' : 'Studio Gallery'}
              </button>

              {/* Option 3: Google Drive Image Link */}
              <button
                type="button"
                onClick={() => setShowDrivePanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  showDrivePanel
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                {showDrivePanel ? 'Hide Google Drive' : 'Google Drive Image Link'}
              </button>
            </div>
          </div>

          {uploadingCount > 0 && (
            <div className="mt-4">
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Direct HTTPS Image URL input */}
          <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Link2
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste an https:// image URL..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Add URL
            </button>
          </div>
        </div>

        {/* Studio Photography Quick Picker */}
        {showStudioPicker && (
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <p className="text-xs font-medium text-slate-700 mb-3">
              Select from ready-to-use Kova Lounge studio product photography:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {STUDIO_GALLERY_IMAGES.map((item) => {
                const selected = images.includes(item.url);
                return (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => handleAddStudioImage(item.url)}
                    className={`group text-left rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                      selected
                        ? 'border-emerald-600 ring-2 ring-emerald-600/20'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-slate-100 relative">
                      <SafeImage
                        src={item.url}
                        alt={item.label}
                        className="w-full h-full object-cover"
                      />
                      {selected && (
                        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <p className="p-2 text-[11px] font-medium text-slate-700 truncate">
                      {item.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Option 3 Panel: Google Drive Image Link */}
        {showDrivePanel && (
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">
                  Google Drive Image Link
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Paste a Google Drive sharing link. Make sure the file permission is set to{' '}
                  <span className="font-medium text-slate-700">Anyone with the link – Viewer</span>.
                </p>
              </div>
              {driveFileId && (
                <span className="text-[11px] font-mono text-slate-500 truncate max-w-[220px]">
                  ID: {driveFileId}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Cloud
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="url"
                  value={driveLinkInput}
                  onChange={(e) => handleDriveLinkChange(e.target.value)}
                  placeholder="https://drive.google.com/file/d/FILE_ID/view?usp=sharing"
                  aria-label="Google Drive image sharing link"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>
              <button
                type="button"
                disabled={drivePreviewState !== 'loaded'}
                onClick={handleAddDriveImage}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Add Google Drive Image
              </button>
            </div>

            {driveError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span>{driveError}</span>
              </div>
            )}

            {/* Live Google Drive Preview Before Adding/Saving */}
            {drivePreviewUrl && drivePreviewState !== 'error' && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="w-36 aspect-[4/3] rounded-md overflow-hidden bg-slate-200 shrink-0 relative flex items-center justify-center">
                  {drivePreviewState === 'loading' && (
                    <Loader2
                      className="w-5 h-5 text-slate-500 animate-spin absolute"
                      aria-hidden="true"
                    />
                  )}
                  <img
                    src={drivePreviewUrl}
                    alt="Google Drive preview"
                    referrerPolicy="no-referrer"
                    onLoad={() => setDrivePreviewState('loaded')}
                    onError={handleDrivePreviewError}
                    className={`w-full h-full object-cover transition-opacity ${
                      drivePreviewState === 'loaded' ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    {drivePreviewState === 'loaded' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        Image verified and ready to add
                      </>
                    ) : (
                      'Checking Google Drive image preview...'
                    )}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 break-all">
                    {drivePreviewUrl}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {uploadError && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            {uploadError}
          </div>
        )}

        {/* Image Preview Grid */}
        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="rounded-xl overflow-hidden border border-slate-200 bg-white flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 relative">
                  <SafeImage
                    src={url}
                    alt={`Product preview ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold bg-slate-900/90 text-white rounded">
                      Cover Photo
                    </span>
                  )}
                </div>
                <div className="p-2 flex items-center justify-between gap-2 border-t border-slate-100">
                  <div className="min-w-0">
                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={() => handleMakeCover(idx)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        <Star className="w-3 h-3" aria-hidden="true" />
                        Make Cover
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        {getImageSourceLabel(url)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    aria-label={`Remove image ${idx + 1}`}
                    className="p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Additional Product Details & Specifications */}
      <div className="pt-6 border-t border-slate-200 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-slate-900">
              Product Specifications (Optional)
            </label>
            <button
              type="button"
              onClick={handleAddSpecRow}
              disabled={specs.length >= SCHEMA_LIMITS.productMaxSpecs}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Spec Row
            </button>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Use &ldquo;Label: Value&rdquo; format (for example, <span className="font-mono">Dimensions: 105 × 95 × 76 cm</span> or <span className="font-mono">Fabric: Wide-Wale Corduroy</span>).
          </p>

          <div className="space-y-2.5">
            {specs.map((spec, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.productSpecLineMax}
                  value={spec}
                  onChange={(e) => handleSpecChange(idx, e.target.value)}
                  placeholder="e.g., Fabric: 100% Heavyweight Bouclé"
                  className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveSpecRow(idx)}
                  aria-label={`Remove specification ${idx + 1}`}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="prod-details"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Additional Product Details (Optional)
          </label>
          <textarea
            id="prod-details"
            rows={3}
            maxLength={SCHEMA_LIMITS.productDetailsMax}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Care instructions, lead time, custom fabric options, or liner information..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
          />
        </div>
      </div>

      {/* Status & Visibility */}
      <div className="pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <span className="block text-sm font-semibold text-slate-900 mb-2">
            Product Status
          </span>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setStatus('active')}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                status === 'active'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active (Visible)
            </button>
            <button
              type="button"
              onClick={() => setStatus('inactive')}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                status === 'inactive'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inactive (Hidden)
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Inactive products are strictly hidden from customers by Firestore security rules.
          </p>
        </div>

        <div>
          <span className="block text-sm font-semibold text-slate-900 mb-2">
            Homepage Highlight
          </span>
          <label className="inline-flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-white cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span>
              <span className="block text-xs font-semibold text-slate-900">
                Feature this product on homepage
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                Displays in the Featured Pieces showcase above the full catalog.
              </span>
            </span>
          </label>
        </div>
      </div>

      {/* Bottom Save Bar */}
      <div className="pt-6 border-t border-slate-200 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || uploadingCount > 0 || categories.length === 0}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
        >
          {saving ? 'Saving Product...' : 'Save Product'}
        </button>
      </div>
    </form>
  );
}
