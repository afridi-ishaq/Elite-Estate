
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Tag,
  MapPin,
  Image as ImageIcon,
  UserRound,
  Star,
  Save,
  Loader2,
  Upload,
  X,
  GripVertical,
  CheckCircle2,
  Images,
} from "lucide-react";

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/20";

const MAX_FILES = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function FormSection({ icon: Icon, title, description, children }) {
  return (
    <section>
      <div className="mb-4 border-b border-slate-200 pb-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Icon className="h-4 w-4 text-[#0F4C5C]" />
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

export default function CreatePropertyForm({ agents = [] }) {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const previewUrlsRef = useRef(new Set());

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [images, setImages] = useState([]);
  const [coverId, setCoverId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    city: "",
    price: "",
    bedrooms: "",
    bathrooms: "",
    featured: false,
    propertyType: "House",
    agentId: "",
  });

  useEffect(() => {
  return () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current.clear();
  };
}, []);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function addFiles(fileList) {
    setError("");

    const selectedFiles = Array.from(fileList || []);
    if (!selectedFiles.length) return;

    const validFiles = [];

    for (const file of selectedFiles) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`${file.name}: unsupported format. Use JPEG, PNG, WebP or AVIF.`);
        continue;
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE) {
        setError(`${file.name}: each image must be smaller than 5 MB.`);
        continue;
      }

      validFiles.push(file);
    }

    const remainingSlots = MAX_FILES - images.length;
    const filesToAdd = validFiles.slice(0, remainingSlots);

    if (validFiles.length > remainingSlots) {
      setError(`You can upload a maximum of ${MAX_FILES} images.`);
    }

    if (!filesToAdd.length) return;

    const newImages = filesToAdd.map((file) => {
  const preview = URL.createObjectURL(file);
  previewUrlsRef.current.add(preview);

  return {
    id: crypto.randomUUID(),
    file,
    preview,
  };
});

    setImages((prev) => [...prev, ...newImages]);

    if (!coverId && newImages.length) {
      setCoverId(newImages[0].id);
    }
  }

  function removeImage(id) {
    const imageToRemove = images.find((image) => image.id === id);
    if (imageToRemove) {
  URL.revokeObjectURL(imageToRemove.preview);
  previewUrlsRef.current.delete(imageToRemove.preview);
}

    const remaining = images.filter((image) => image.id !== id);
    setImages(remaining);

    if (coverId === id) {
      setCoverId(remaining[0]?.id || null);
    }
  }

  function moveImage(fromIndex, toIndex) {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      toIndex >= images.length
    ) {
      return;
    }

    setImages((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return updated;
    });
  }

  async function uploadImages() {
    if (!images.length) return [];

    const orderedImages = [
      ...images.filter((image) => image.id === coverId),
      ...images.filter((image) => image.id !== coverId),
    ];

    const uploadData = new FormData();
    orderedImages.forEach((image) => {
      uploadData.append("files", image.file);
    });

    setUploading(true);
    setUploadStatus(`Uploading ${orderedImages.length} image(s)...`);

    try {
      const response = await fetch("/api/property-images", {
        method: "POST",
        body: uploadData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Image upload failed.");
      }

      return data.images.map((image) => image.url);
    } finally {
      setUploading(false);
      setUploadStatus("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (images.length > MAX_FILES) {
      setError(`You can upload a maximum of ${MAX_FILES} images.`);
      return;
    }

    setLoading(true);

    try {
      const imageUrls = await uploadImages();

      const response = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          images: imageUrls,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || data.error || "Could not save the property."
        );
      }

      router.push("/admin/properties");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
      setUploading(false);
    }
  }

  const isBusy = loading || uploading;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <FormSection
        icon={Building2}
        title="General Information"
        description="Enter the basic information about your property."
      >
        <div className="space-y-4">
          <Field label="Property Title">
            <input
              name="title"
              placeholder="e.g. Modern Luxury Villa in DHA"
              value={form.title}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </Field>

          <Field label="Property Description">
            <textarea
              name="description"
              placeholder="Provide a comprehensive description of the property..."
              rows={4}
              value={form.description}
              onChange={handleChange}
              required
              className={`${inputClass} resize-y`}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        icon={Tag}
        title="Classification & Pricing"
        description="Specify the property category and asking price."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Property Type">
            <select
              name="propertyType"
              value={form.propertyType}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="House">House</option>
              <option value="Villa">Villa</option>
              <option value="Apartment">Apartment</option>
              <option value="Commercial">Commercial</option>
              <option value="Plot">Plot</option>
            </select>
          </Field>

          <Field label="Price (PKR)">
            <input
              name="price"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="e.g. 50000000"
              value={form.price}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        icon={MapPin}
        title="Location & Specifications"
        description="Provide location and property details."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="City">
            <input
              name="city"
              placeholder="e.g. Islamabad"
              value={form.city}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </Field>

          <Field label="Bedrooms">
            <input
              name="bedrooms"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="0"
              value={form.bedrooms}
              onChange={handleChange}
              className={inputClass}
            />
          </Field>

          <Field label="Bathrooms">
            <input
              name="bathrooms"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="0"
              value={form.bathrooms}
              onChange={handleChange}
              className={inputClass}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        icon={UserRound}
        title="Agent Assignment"
        description="Assign this listing to an agent's portfolio."
      >
        <Field label="Listing Agent">
          <select
            name="agentId"
            value={form.agentId}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="">No Agent Assigned</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
        </Field>
      </FormSection>

      <FormSection
        icon={Images}
        title="Property Images"
        description="Upload up to 10 images. Choose a cover image and drag images to reorder them."
      >
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            disabled={isBusy || images.length >= MAX_FILES}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center transition hover:border-[#0F4C5C] hover:bg-[#0F4C5C]/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C]">
              <Upload className="h-6 w-6" />
            </span>
            <span className="text-sm font-semibold text-slate-800">
              Click to upload or drag images here
            </span>
            <span className="mt-1 text-xs text-slate-500">
              JPEG, PNG, WebP or AVIF · Maximum 5 MB each · Up to 10 images
            </span>
            <span className="mt-3 text-xs font-medium text-[#0F4C5C]">
              {images.length} / {MAX_FILES} images selected
            </span>
          </button>

          {images.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">
                  Selected images
                </p>
                <p className="text-xs text-slate-500">
                  Drag to change order
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {images.map((image, index) => (
                  <div
                    key={image.id}
                    draggable={!isBusy}
                    onDragStart={() => setDraggedIndex(index)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedIndex !== null) {
                        moveImage(draggedIndex, index);
                      }
                      setDraggedIndex(null);
                    }}
                    onDragEnd={() => setDraggedIndex(null)}
                    className={`group relative overflow-hidden rounded-xl border bg-white ${
                      draggedIndex === index
                        ? "border-[#0F4C5C] opacity-50"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-slate-100">
                      <img
                        src={image.preview}
                        alt={`Property image ${index + 1}`}
                        className="h-full w-full object-cover"
                      />

                      <div className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-xs text-white">
                        <GripVertical className="h-3 w-3" />
                        {index + 1}
                      </div>

                      {coverId === image.id && (
                        <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-[#C89B3C] px-2 py-1 text-xs font-semibold text-white">
                          <Star className="h-3 w-3 fill-current" />
                          Cover
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => removeImage(image.id)}
                        aria-label="Remove image"
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-600 shadow transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 p-2">
                      <button
                        type="button"
                        disabled={isBusy || coverId === image.id}
                        onClick={() => setCoverId(image.id)}
                        className="flex min-w-0 items-center gap-1 text-xs font-medium text-[#0F4C5C] hover:underline disabled:opacity-50"
                      >
                        {coverId === image.id ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Cover image
                          </>
                        ) : (
                          "Set as cover"
                        )}
                      </button>
                      <span className="max-w-[90px] truncate text-[10px] text-slate-400">
                        {image.file.name}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {uploadStatus && (
            <div className="flex items-center gap-2 rounded-lg bg-[#0F4C5C]/5 p-3 text-sm text-[#0F4C5C]">
              <Loader2 className="h-4 w-4 animate-spin" />
              {uploadStatus}
            </div>
          )}
        </div>
      </FormSection>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="featured"
            checked={form.featured}
            onChange={handleChange}
            className="mt-0.5 h-5 w-5 accent-[#0F4C5C]"
          />
          <div>
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Star className="h-4 w-4 text-[#C89B3C]" />
              Featured Property
            </span>
            <p className="mt-1 text-xs text-slate-500">
              Highlight this property in featured listings on your website.
            </p>
          </div>
        </label>
      </div>

      {error && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => router.push("/admin/properties")}
          disabled={isBusy}
          className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F4C5C] to-[#136175] px-8 py-3 text-sm font-semibold text-white shadow-md shadow-[#0F4C5C]/20 transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBusy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {uploading ? "Uploading Images..." : "Saving Property..."}
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Property
            </>
          )}
        </button>
      </div>
    </form>
  );
}
