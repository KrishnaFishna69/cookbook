"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StarRating } from "./StarRating";
import { PhotoDropzone } from "./PhotoDropzone";
import { uploadFileWithProgress } from "@/lib/uploadWithProgress";

export function AddReviewForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/reviews/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), title: title.trim(), notes, rating }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add review");
      }
      const created = await res.json();
      if (photos.length > 0) {
        for (const photo of photos) {
          await uploadFileWithProgress({
            url: `/api/reviews/${created.id}/photos`,
            file: photo,
            onProgress: (p) =>
              setUploadProgress((prev) => ({
                ...prev,
                [photo.name]: p,
              })),
          });
        }
      }
      router.push("/journal");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-amber-200/60 bg-white/90 p-6 shadow-sm"
    >
      <div className="space-y-5">
        <div>
          <label
            htmlFor="url"
            className="mb-1 block text-sm font-medium text-amber-900"
          >
            Recipe URL *
          </label>
          <input
            id="url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            required
            className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-amber-950 placeholder:text-amber-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
          />
        </div>
        <div>
          <label
            htmlFor="title"
            className="mb-1 block text-sm font-medium text-amber-900"
          >
            Title (optional)
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Grandma's Chocolate Chip Cookies"
            className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-amber-950 placeholder:text-amber-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-amber-900">
            Rating
          </label>
          <StarRating value={rating} onChange={setRating} />
        </div>
        <div>
          <label
            htmlFor="notes"
            className="mb-1 block text-sm font-medium text-amber-900"
          >
            Notes
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What worked? Any adjustments? Tips for next time?"
            rows={5}
            className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-amber-950 placeholder:text-amber-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
          />
        </div>
        <div>
          <label
            htmlFor="photos"
            className="mb-1 block text-sm font-medium text-amber-900"
          >
            Photos (optional)
          </label>
          <PhotoDropzone
            multiple
            disabled={loading}
            onFilesSelected={(files) => setPhotos(files)}
          />
          {photos.length > 0 && (
            <div className="mt-2 space-y-2">
              {photos.map((photo) => {
                const p = uploadProgress[photo.name] ?? 0;
                return (
                  <div key={photo.name}>
                    <div className="mb-1 flex items-center justify-between text-xs text-amber-700">
                      <span className="truncate">{photo.name}</span>
                      <span>{p}%</span>
                    </div>
                    <div className="h-2 rounded bg-amber-100">
                      <div
                        className="h-2 rounded bg-amber-500 transition-all"
                        style={{ width: `${p}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-1 text-xs text-amber-600">
            JPG, PNG, WEBP, or HEIC up to 8MB each
          </p>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-amber-700 px-4 py-3 font-medium text-white transition hover:bg-amber-800 disabled:opacity-60"
        >
          {loading ? "Adding..." : "Add to journal"}
        </button>
      </div>
    </form>
  );
}
