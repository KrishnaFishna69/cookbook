"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";

export function Nav({ user }: { user: { name?: string | null; image?: string | null } }) {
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
            href="/journal"
            className="text-sm font-medium text-amber-800 hover:text-amber-950"
          >
            My Journal
          </Link>
          <Link
            href="/profile"
            className="text-sm font-medium text-amber-800 hover:text-amber-950"
          >
            Profile
          </Link>
          <Link
            href="/add"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-700"
          >
            Add review
          </Link>
          <div className="flex items-center gap-2">
            {user.image ? (
              <img
                src={user.image}
                alt=""
                className="h-8 w-8 rounded-full"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-200 text-sm font-medium text-amber-800">
                {(user.name || "?")[0]}
              </div>
            )}
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="text-sm text-amber-700 hover:text-amber-950"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
