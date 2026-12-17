
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2, Tag, MapPin, Images, UserRound, Star,
  Save, Loader2, Upload, X, GripVertical, CheckCircle2,
} from "lucide-react";

const MAX_FILES = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/20";

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 border-b border-slate-200 pb-3 text-base font-semibold text-slate-900">
        <Icon className="h-4 w-4 text-[#0F4C5C]" />
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function EditPropertyForm({ property, agents = [] }) {
  const router = useRouter();
  const fileInputRef = useRef(null);
  const previewUrlsRef = useRef(new Set());

  const [images, setImages] = useState(() =>
    (property.images || []).slice(0, MAX_FILES).map((url, index) => ({
      id: `existing-${index}-${url}`,
      url,
      preview: url,
      file: null,
    }))
  );

  const [coverId, setCoverId] = useState(
    property.images?.length ? `existing-0-${property.images[0]}` : null
  );

  const [draggedIndex, setDraggedIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: property.title || "",
    description: property.description || "",
    city: property.city || "",
    price: String(property.price ?? ""),
    bedrooms: String(property.bedrooms ?? 0),
    bathrooms: String(property.bathrooms ?? 0),
    propertyType: property.propertyType || "House",
    agentId: property.agentId || "",
    featured: Boolean(property.featured),
  });

  useEffect(() => {
    const previewUrls = previewUrlsRef.current;
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.clear();
    };
  }, []);

  function handleChange(event) {
    const { name, value, checked, type } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function addFiles(fileList) {
    setError("");
    const selected = Array.from(fileList || []);
    const valid = [];

    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`${file.name}: use JPEG, PNG, WebP or AVIF.`);
        continue;
      }
      if (!file.size || file.size > MAX_FILE_SIZE) {
        setError(`${file.name}: image must be 5 MB or smaller.`);
        continue;
      }
      valid.push(file);
    }

    const slots = MAX_FILES - images.length;
    if (valid.length > slots) {
      setError(`You can have a maximum of ${MAX_FILES} images.`);
    }

    const added = valid.slice(0, slots).map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrlsRef.current.add(preview);
      return { id: crypto.randomUUID(), file, preview, url: null };
    });

    setImages((prev) => [...prev, ...added]);

    if (!coverId && added.length) setCoverId(added[0].id);
  }

  function removeImage(id) {
    const target = images.find((image) => image.id === id);
    if (target?.file) {
      URL.revokeObjectURL(target.preview);
      previewUrlsRef.current.delete(target.preview);
    }

    const remaining = images.filter((image) => image.id !== id);
    setImages(remaining);

    if (coverId === id) setCoverId(remaining[0]?.id || null);
  }

  function moveImage(from, to) {
    if (from === to || to < 0 || to >= images.length) return;

    setImages((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(from, 1);
      updated.splice(to, 0, moved);
      return updated;
    });
  }

  async function uploadNewImages() {
    const newImages = images.filter((image) => image.file);
    if (!newImages.length) return [];

    const data = new FormData();
    newImages.forEach((image) => data.append("files", image.file));

    setUploading(true);
    try {
      const response = await fetch("/api/property-images", {
        method: "POST",
        body: data,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Image upload failed.");
      }

      return result.images.map((image) => image.url);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.title.trim() || !form.description.trim() || !form.city.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setLoading(true);

    try {
      const newImages = images.filter((image) => image.file);
const newUrls = await uploadNewImages();

const uploadedUrlById = new Map(
  newImages.map((image, index) => [image.id, newUrls[index]])
);

const orderedImages = [
  ...images.filter((image) => image.id === coverId),
  ...images.filter((image) => image.id !== coverId),
];

const finalImageUrls = orderedImages.map((image) =>
  image.file ? uploadedUrlById.get(image.id) : image.url
);

if (finalImageUrls.some((url) => !url)) {
  throw new Error("Some images could not be uploaded correctly.");
}

      const response = await fetch(`/api/properties/${property.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          images: finalImageUrls,
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update property.");
      }

      router.push("/admin/properties");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const busy = loading || uploading;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Section icon={Building2} title="General Information">
        <div className="space-y-4">
          <Field label="Property Title">
            <input name="title" value={form.title} onChange={handleChange} required className={inputClass} />
          </Field>
          <Field label="Description">
            <textarea name="description" rows={4} value={form.description} onChange={handleChange} required className={`${inputClass} resize-y`} />
          </Field>
        </div>
      </Section>

      <Section icon={Tag} title="Classification & Pricing">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Property Type">
            <select name="propertyType" value={form.propertyType} onChange={handleChange} className={inputClass}>
              {["House", "Villa", "Apartment", "Commercial", "Plot"].map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field label="Price (PKR)">
            <input name="price" type="number" min="0" value={form.price} onChange={handleChange} required className={inputClass} />
          </Field>
        </div>
      </Section>

      <Section icon={MapPin} title="Location & Specifications">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="City">
            <input name="city" value={form.city} onChange={handleChange} required className={inputClass} />
          </Field>
          <Field label="Bedrooms">
            <input name="bedrooms" type="number" min="0" value={form.bedrooms} onChange={handleChange} className={inputClass} />
          </Field>
          <Field label="Bathrooms">
            <input name="bathrooms" type="number" min="0" value={form.bathrooms} onChange={handleChange} className={inputClass} />
          </Field>
        </div>
      </Section>

      <Section icon={UserRound} title="Agent Assignment">
        <Field label="Listing Agent">
          <select name="agentId" value={form.agentId} onChange={handleChange} className={inputClass}>
            <option value="">No Agent Assigned</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>{agent.name}</option>
            ))}
          </select>
        </Field>
      </Section>

      <Section icon={Images} title="Property Images">
        <p className="mb-3 text-xs text-slate-500">
          Existing images are retained unless removed. Upload up to 10 images total.
          The first image is the cover image.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          className="hidden"
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <button
          type="button"
          disabled={busy || images.length >= MAX_FILES}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            addFiles(event.dataTransfer.files);
          }}
          className="flex w-full flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center hover:border-[#0F4C5C] disabled:opacity-50"
        >
          <Upload className="mb-2 h-6 w-6 text-[#0F4C5C]" />
          <span className="text-sm font-semibold">Click or drag images here</span>
          <span className="mt-1 text-xs text-slate-500">JPEG, PNG, WebP, AVIF · 5 MB each</span>
          <span className="mt-2 text-xs font-medium text-[#0F4C5C]">{images.length} / {MAX_FILES} images</span>
        </button>

        {images.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((image, index) => (
              <div
                key={image.id}
                draggable={!busy}
                onDragStart={() => setDraggedIndex(index)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (draggedIndex !== null) moveImage(draggedIndex, index);
                  setDraggedIndex(null);
                }}
                onDragEnd={() => setDraggedIndex(null)}
                className={`overflow-hidden rounded-xl border bg-white ${draggedIndex === index ? "opacity-50" : ""}`}
              >
                <div className="relative aspect-[4/3] bg-slate-100">
                  <img src={image.preview} alt={`Property image ${index + 1}`} className="h-full w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
                    <GripVertical className="inline h-3 w-3" /> {index + 1}
                  </span>
                  {coverId === image.id && (
                    <span className="absolute bottom-2 left-2 rounded bg-[#C89B3C] px-2 py-1 text-xs font-semibold text-white">
                      <Star className="inline h-3 w-3 fill-current" /> Cover
                    </span>
                  )}
                  <button type="button" disabled={busy} onClick={() => removeImage(image.id)} aria-label="Remove image" className="absolute right-2 top-2 rounded-full bg-white p-1.5 text-red-600 shadow">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="p-2">
                  <button
                    type="button"
                    disabled={busy || coverId === image.id}
                    onClick={() => setCoverId(image.id)}
                    className="text-xs font-medium text-[#0F4C5C] disabled:opacity-50"
                  >
                    {coverId === image.id ? <><CheckCircle2 className="mr-1 inline h-3 w-3" />Cover image</> : "Set as cover"}
                  </button>
                  <p className="mt-1 truncate text-[10px] text-slate-400">
                    {image.file?.name || "Existing image"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <input type="checkbox" name="featured" checked={form.featured} onChange={handleChange} className="mt-1 h-4 w-4 accent-[#0F4C5C]" />
        <span>
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Star className="h-4 w-4 text-[#C89B3C]" /> Featured Property
          </span>
          <span className="mt-1 block text-xs text-slate-500">Highlight this property on your website.</span>
        </span>
      </label>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="flex justify-end gap-3 border-t pt-6">
        <button type="button" disabled={busy} onClick={() => router.push("/admin/properties")} className="rounded-xl border px-6 py-3 text-sm text-slate-600 hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-8 py-3 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {uploading ? "Uploading Images..." : loading ? "Saving Changes..." : "Update Property"}
        </button>
      </div>
    </form>
  );
}
