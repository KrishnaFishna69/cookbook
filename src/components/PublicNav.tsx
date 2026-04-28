"use client";

import Link from "next/link";

export function PublicNav() {
  return (
    <nav className="border-b border-amber-200/60 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="font-serif text-xl font-bold text-amber-950">
          Recipe Journal
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href="/pantry"
            className="text-sm font-medium text-amber-800 hover:text-amber-950"
          >
            Pantry match
          </Link>
          <Link
            href="/login"
            className="text-sm font-medium text-amber-800 hover:text-amber-950"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-700"
          >
            Sign up
          </Link>
        </div>
      </div>
    </nav>
  );
}
