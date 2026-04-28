"use client";

import { useState } from "react";
import { StarRating } from "./StarRating";
import { PhotoDropzone } from "./PhotoDropzone";
import { uploadFileWithProgress } from "@/lib/uploadWithProgress";

export type ReviewEntry = {
  id: string;
  notes: string;
  rating: number;
  createdAt: string;
  updatedAt: string;
  madeAgainCount?: number;
  recipe: {
    id: string;
    url: string;
    title: string;
    scrapedTitle?: string | null;
    scrapedAuthor?: string | null;
    scrapedCookTime?: string | null;
    ingredientsJson?: string | null;
  };
  photos?: { id: string; imagePath: string; caption: string }[];
};

export function RecipeEntryCard({
  entry,
  onUpdate,
  onDelete,
  selectionMode = false,
  selected = false,
  onToggleSelected,
}: {
  entry: ReviewEntry;
  onUpdate: () => void;
  onDelete: () => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelected?: () => void;
}) {
  const [notes, setNotes] = useState(entry.notes);
  const [rating, setRating] = useState(entry.rating);
  const [title, setTitle] = useState(entry.recipe.title);
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoProgress, setPhotoProgress] = useState(0);
  const [makingAgain, setMakingAgain] = useState(false);

  const date = new Date(entry.createdAt).toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const displayTitle =
    title ||
    (() => {
      try {
        return new URL(entry.recipe.url).hostname.replace("www.", "");
      } catch {
        return entry.recipe.url;
      }
    })();
  const hasChanges =
    notes !== entry.notes ||
    rating !== entry.rating ||
    title !== entry.recipe.title;

  async function save() {
    setSaving(true);
    try {
      await fetch(`/api/reviews/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, rating, title }),
      });
      onUpdate();
    } finally {
      setSaving(false);
    }
  }

  async function deleteEntry() {
    if (!confirm("Delete this journal entry?")) return;
    setDeleting(true);
    try {
      await fetch(`/api/reviews/${entry.id}`, { method: "DELETE" });
      onUpdate();
    } finally {
      setDeleting(false);
    }
  }

  async function uploadPhoto(file: File) {
    setUploadingPhoto(true);
    setPhotoProgress(0);
    try {
      await uploadFileWithProgress({
        url: `/api/reviews/${entry.id}/photos`,
        file,
        onProgress: (p) => setPhotoProgress(p),
      });
      onUpdate();
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function deletePhoto(photoId: string) {
    const ok = confirm("Delete this photo?");
    if (!ok) return;
    await fetch(`/api/reviews/${entry.id}/photos/${photoId}`, {
      method: "DELETE",
    });
    onUpdate();
  }

  async function markMadeAgain() {
    setMakingAgain(true);
    try {
      const res = await fetch(`/api/reviews/${entry.id}/repeat`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to update");
      }
      onUpdate();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to update");
    } finally {
      setMakingAgain(false);
    }
  }

  const ingredients = (() => {
    try {
      const parsed = entry.recipe.ingredientsJson
        ? JSON.parse(entry.recipe.ingredientsJson)
        : [];
      return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
    } catch {
      return [];
    }
  })();

  return (
    <article
      className={`overflow-hidden rounded-xl border border-amber-200/60 bg-white/90 shadow-sm transition ${
        expanded ? "ring-2 ring-amber-300" : ""
      }`}
    >
      <div
        className="cursor-pointer p-4"
        onClick={() => setExpanded(!expanded)}
        onKeyDown={(e) => e.key === "Enter" && setExpanded(!expanded)}
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
      >
        <div className="flex items-start justify-between gap-3">
          {selectionMode && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelected?.();
              }}
              className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-amber-400 bg-white text-amber-900"
              aria-label={selected ? "Deselect entry" : "Select entry"}
            >
              {selected ? "✓" : ""}
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-serif text-lg font-medium text-amber-950">
              {displayTitle}
            </h3>
            <p className="mt-0.5 text-sm text-amber-700">{date}</p>
          </div>
          <StarRating value={rating} readonly />
        </div>
        <a
          href={entry.recipe.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="mt-2 inline-block truncate text-sm text-amber-600 underline hover:text-amber-800"
        >
          {entry.recipe.url}
        </a>
      </div>

      {expanded && (
        <div
          className="border-t border-amber-100 p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-amber-900">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Recipe name"
                className="w-full rounded-lg border border-amber-200 px-3 py-2 text-amber-950 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-amber-900">
                Rating
              </label>
              <StarRating value={rating} onChange={setRating} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-amber-900">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What worked? Any adjustments? Tips for next time?"
                rows={4}
                className="w-full rounded-lg border border-amber-200 px-3 py-2 text-amber-950 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>
            {(entry.recipe.scrapedAuthor ||
              entry.recipe.scrapedCookTime ||
              ingredients.length > 0) && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                <p className="text-sm font-medium text-amber-900">
                  Auto-scraped from recipe link
                </p>
                {entry.recipe.scrapedAuthor && (
                  <p className="mt-1 text-sm text-amber-800">
                    <span className="font-medium">Author:</span>{" "}
                    {entry.recipe.scrapedAuthor}
                  </p>
                )}
                {entry.recipe.scrapedCookTime && (
                  <p className="mt-1 text-sm text-amber-800">
                    <span className="font-medium">Cook time:</span>{" "}
                    {entry.recipe.scrapedCookTime}
                  </p>
                )}
                {ingredients.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-amber-900">Ingredients</p>
                    <ul className="mt-1 list-inside list-disc text-sm text-amber-800">
                      {ingredients.map((item: string, idx: number) => (
                        <li key={`${idx}-${item}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-amber-900">
                Add photo
              </label>
              <PhotoDropzone
                disabled={uploadingPhoto}
                onFilesSelected={(files) => {
                  const first = files[0];
                  if (first) uploadPhoto(first);
                }}
              />
              {uploadingPhoto && (
                <div className="mt-2">
                  <p className="text-sm text-amber-700">Uploading photo...</p>
                  <div className="mt-1 h-2 rounded bg-amber-100">
                    <div
                      className="h-2 rounded bg-amber-500 transition-all"
                      style={{ width: `${photoProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {!!entry.photos?.length && (
              <div>
                <p className="mb-2 text-sm font-medium text-amber-900">Photos</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {entry.photos.map((photo) => (
                    <div key={photo.id} className="relative overflow-hidden rounded-lg border border-amber-200">
                      <a
                        href={photo.imagePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.imagePath}
                          alt={photo.caption || "Recipe photo"}
                          className="h-28 w-full object-cover"
                        />
                      </a>
                      <button
                        type="button"
                        onClick={() => deletePhoto(photo.id)}
                        className="absolute right-1 top-1 rounded bg-black/60 px-2 py-1 text-xs text-white hover:bg-black/75"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-1">
              <button
                type="button"
                disabled={makingAgain}
                onClick={markMadeAgain}
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                {makingAgain
                  ? "Updating…"
                  : `Made again (${entry.madeAgainCount ?? 0})`}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {hasChanges && (
              <button
                onClick={save}
                disabled={saving}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            )}
            <button
              onClick={deleteEntry}
              disabled={deleting}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
