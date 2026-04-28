"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StarRating } from "./StarRating";

type ListSummary = {
  id: string;
  name: string;
  updatedAt: string;
  _count: { items: number };
};

type ListDetail = ListSummary & {
  items: {
    id: string;
    review: {
      id: string;
      rating: number;
      notes: string;
      recipe: { url: string; title: string };
    };
  }[];
};

export function ProfileLists() {
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ListDetail | null>(null);
  const [newName, setNewName] = useState("");
  const [rename, setRename] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refreshLists() {
    const res = await fetch("/api/lists");
    if (res.ok) {
      const data = await res.json();
      setLists(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    refreshLists();
  }, []);

  useEffect(() => {
    if (!selectedListId) {
      setDetail(null);
      return;
    }
    fetch(`/api/lists/${selectedListId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setDetail(d);
        if (d?.name) setRename(d.name);
      });
  }, [selectedListId]);

  async function createList(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const name = newName.trim();
    if (!name) return;
    const res = await fetch("/api/lists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to create list");
      return;
    }
    setNewName("");
    await refreshLists();
  }

  async function saveRename() {
    if (!selectedListId) return;
    const name = rename.trim();
    if (!name) return;
    await fetch(`/api/lists/${selectedListId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    await refreshLists();
    setSelectedListId(null);
  }

  async function deleteList() {
    if (!selectedListId) return;
    if (!confirm("Delete this list? Entries stay in your journal.")) return;
    await fetch(`/api/lists/${selectedListId}`, { method: "DELETE" });
    setSelectedListId(null);
    await refreshLists();
  }

  async function removeFromList(reviewId: string) {
    if (!selectedListId) return;
    await fetch(`/api/lists/${selectedListId}/items`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewIds: [reviewId] }),
    });
    const res = await fetch(`/api/lists/${selectedListId}`);
    if (res.ok) setDetail(await res.json());
    await refreshLists();
  }

  if (loading) {
    return <p className="text-amber-700">Loading lists…</p>;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h2 className="mb-4 font-serif text-xl font-bold text-amber-950">
          Your lists
        </h2>
        <form onSubmit={createList} className="mb-4 flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New list name"
            className="flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-amber-950"
          />
          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            Create
          </button>
        </form>
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        <ul className="space-y-2">
          {lists.length === 0 ? (
            <li className="text-sm text-amber-700">
              No lists yet. Create one, then use{" "}
              <Link href="/journal" className="font-medium underline">
                My Journal
              </Link>{" "}
              → Organize into lists.
            </li>
          ) : (
            lists.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedListId((id) => (id === l.id ? null : l.id))
                  }
                  className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition ${
                    selectedListId === l.id
                      ? "border-amber-500 bg-amber-50"
                      : "border-amber-200 bg-white hover:border-amber-300"
                  }`}
                >
                  <span className="font-medium text-amber-950">{l.name}</span>
                  <span className="text-sm text-amber-600">
                    {l._count.items} items
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>

      <div>
        <h2 className="mb-4 font-serif text-xl font-bold text-amber-950">
          List details
        </h2>
        {!selectedListId && (
          <p className="text-sm text-amber-700">Select a list to edit or view items.</p>
        )}
        {selectedListId && detail && (
          <div className="space-y-4 rounded-xl border border-amber-200 bg-white/90 p-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-amber-900">
                Rename list
              </label>
              <div className="flex gap-2">
                <input
                  value={rename}
                  onChange={(e) => setRename(e.target.value)}
                  className="flex-1 rounded-lg border border-amber-200 px-3 py-2 text-amber-950"
                />
                <button
                  type="button"
                  onClick={saveRename}
                  className="rounded-lg bg-amber-600 px-3 py-2 text-sm text-white hover:bg-amber-700"
                >
                  Save
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={deleteList}
              className="text-sm text-red-600 hover:underline"
            >
              Delete list
            </button>

            <div>
              <h3 className="mb-2 text-sm font-medium text-amber-900">Entries</h3>
              {detail.items.length === 0 ? (
                <p className="text-sm text-amber-700">This list is empty.</p>
              ) : (
                <ul className="space-y-3">
                  {detail.items.map((item) => {
                    const t =
                      item.review.recipe.title ||
                      (() => {
                        try {
                          return new URL(item.review.recipe.url).hostname.replace(
                            "www.",
                            ""
                          );
                        } catch {
                          return item.review.recipe.url;
                        }
                      })();
                    return (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-amber-100 bg-amber-50/40 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-amber-950">{t}</p>
                          <StarRating value={item.review.rating} readonly />
                          <a
                            href={item.review.recipe.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 block truncate text-xs text-amber-600 underline"
                          >
                            {item.review.recipe.url}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromList(item.review.id)}
                          className="shrink-0 text-xs text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
