"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RecipeEntryCard, type ReviewEntry } from "./RecipeEntryCard";
import { formatRating } from "@/lib/rating";
import { RecommendedForYou } from "./RecommendedForYou";

type ViewMode = "list" | "calendar";

type RecipeListSummary = { id: string; name: string; _count: { items: number } };

export function JournalView() {
  const [entries, setEntries] = useState<ReviewEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lists, setLists] = useState<RecipeListSummary[]>([]);
  const [listIdToAdd, setListIdToAdd] = useState("");
  const [bulkMessage, setBulkMessage] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);

  async function fetchEntries() {
    try {
      const res = await fetch("/api/reviews");
      if (res.ok) {
        const data = await res.json();
        setEntries(data);
      }
    } catch (err) {
      console.error("Failed to fetch entries:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchEntries();
  }, []);

  useEffect(() => {
    fetch("/api/lists")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setLists(Array.isArray(data) ? data : []))
      .catch(() => setLists([]));
  }, []);

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function addSelectedToList() {
    if (!listIdToAdd || selectedIds.size === 0) return;
    setBulkLoading(true);
    setBulkMessage("");
    try {
      const res = await fetch(`/api/lists/${listIdToAdd}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewIds: [...selectedIds] }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Could not add to list");
      }
      setBulkMessage(`Added ${selectedIds.size} entr${selectedIds.size === 1 ? "y" : "ies"} to list.`);
      setSelectedIds(new Set());
      setSelectionMode(false);
    } catch (e) {
      setBulkMessage(e instanceof Error ? e.message : "Failed");
    } finally {
      setBulkLoading(false);
    }
  }

  return (
    <div>
      <RecommendedForYou />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/add"
            className="rounded-lg bg-amber-600 px-5 py-2.5 font-medium text-white transition hover:bg-amber-700"
          >
            Add review
          </Link>
          {viewMode === "list" && entries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectionMode((v) => !v);
                setSelectedIds(new Set());
                setBulkMessage("");
              }}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                selectionMode
                  ? "border-amber-600 bg-amber-100 text-amber-950"
                  : "border-amber-200 bg-white text-amber-800 hover:bg-amber-50"
              }`}
            >
              {selectionMode ? "Cancel selection" : "Organize into lists"}
            </button>
          )}
        </div>
        <div className="flex rounded-lg border border-amber-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              viewMode === "list"
                ? "bg-amber-100 text-amber-900"
                : "text-amber-700 hover:bg-amber-50"
            }`}
          >
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("calendar")}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              viewMode === "calendar"
                ? "bg-amber-100 text-amber-900"
                : "text-amber-700 hover:bg-amber-50"
            }`}
          >
            Calendar
          </button>
        </div>
      </div>

      {selectionMode && viewMode === "list" && entries.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-amber-900">
              Add selected to list ({selectedIds.size} selected)
            </label>
            <select
              value={listIdToAdd}
              onChange={(e) => setListIdToAdd(e.target.value)}
              className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-amber-950"
            >
              <option value="">Choose a list…</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l._count.items} items)
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-amber-700">
              Create and manage lists in{" "}
              <Link href="/profile" className="font-medium underline">
                Profile
              </Link>
              .
            </p>
          </div>
          <button
            type="button"
            disabled={bulkLoading || !listIdToAdd || selectedIds.size === 0}
            onClick={addSelectedToList}
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
          >
            {bulkLoading ? "Adding…" : "Add to list"}
          </button>
        </div>
      )}
      {bulkMessage && (
        <p className="mb-4 text-sm text-amber-800">{bulkMessage}</p>
      )}

      {loading ? (
        <p className="py-12 text-center text-amber-700">Loading...</p>
      ) : viewMode === "list" ? (
        entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 py-16 text-center">
            <p className="text-amber-800">
              No entries yet.{" "}
              <Link href="/add" className="font-medium text-amber-700 underline">
                Add a review
              </Link>{" "}
              to start your journal!
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {entries.map((entry) => (
              <li key={entry.id} id={`entry-${entry.id}`}>
                <RecipeEntryCard
                  entry={entry}
                  onUpdate={fetchEntries}
                  onDelete={fetchEntries}
                  selectionMode={selectionMode}
                  selected={selectedIds.has(entry.id)}
                  onToggleSelected={() => toggleSelected(entry.id)}
                />
              </li>
            ))}
          </ul>
        )
      ) : (
        <CalendarView
          entries={entries}
          onSelectEntry={(id) => {
            setViewMode("list");
            setTimeout(() => {
              document.getElementById(`entry-${id}`)?.scrollIntoView();
            }, 50);
          }}
        />
      )}
    </div>
  );
}

function CalendarView({
  entries,
  onSelectEntry,
}: {
  entries: ReviewEntry[];
  onSelectEntry: (id: string) => void;
}) {
  const [month, setMonth] = useState(new Date());
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const year = month.getFullYear();
  const monthNum = month.getMonth();
  const firstDay = new Date(year, monthNum, 1).getDay();
  const daysInMonth = new Date(year, monthNum + 1, 0).getDate();

  const entriesByDate: Record<string, ReviewEntry[]> = {};
  entries.forEach((e) => {
    const d = new Date(e.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (!entriesByDate[key]) entriesByDate[key] = [];
    entriesByDate[key].push(e);
  });

  const weeks: { day: number | null; entries: ReviewEntry[] }[][] = [];
  let week: { day: number | null; entries: ReviewEntry[] }[] = [];
  for (let i = 0; i < firstDay; i++) week.push({ day: null, entries: [] });
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${monthNum}-${d}`;
    week.push({
      day: d,
      entries: entriesByDate[key] || [],
    });
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) {
    while (week.length < 7)
      week.push({ day: null, entries: [] });
    weeks.push(week);
  }

  const monthLabel = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="rounded-xl border border-amber-200/60 bg-white/90 p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1))
          }
          className="rounded p-2 text-amber-700 hover:bg-amber-100"
        >
          ←
        </button>
        <h3 className="font-serif text-lg font-medium text-amber-950">
          {monthLabel}
        </h3>
        <button
          type="button"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1))
          }
          className="rounded p-2 text-amber-700 hover:bg-amber-100"
        >
          →
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-amber-600">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="mt-2 space-y-1">
        {weeks.map((w, wi) => (
          <div key={wi} className="grid grid-cols-7 gap-1">
            {w.map((cell, di) => (
              <div
                key={di}
                className="min-h-[80px] rounded border border-amber-100/80 bg-amber-50/30 p-1"
              >
                {cell.day !== null && (
                  <span className="mb-1 block text-xs font-medium text-amber-600">
                    {cell.day}
                  </span>
                )}
                {cell.entries.length > 0 ? (
                  <div className="space-y-1">
                    {cell.entries.slice(0, 2).map((e) => {
                      const title =
                        e.recipe.title ||
                        (() => {
                          try {
                            return new URL(e.recipe.url).hostname.replace(
                              "www.",
                              ""
                            );
                          } catch {
                            return "Recipe";
                          }
                        })();
                      return (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => onSelectEntry(e.id)}
                          className="block w-full truncate rounded bg-amber-200/60 px-1 py-0.5 text-left text-xs text-amber-900 hover:bg-amber-200"
                          title={`${title} ★${formatRating(e.rating)}`}
                        >
                          ★{formatRating(e.rating)} {title.slice(0, 12)}
                          {title.length > 12 ? "…" : ""}
                        </button>
                      );
                    })}
                    {cell.entries.length > 2 && (
                      <span className="text-xs text-amber-600">
                        +{cell.entries.length - 2} more
                      </span>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-amber-600">
        Click an entry in the calendar to jump to it in list view, or switch to
        List view to see full details.
      </p>
    </div>
  );
}
