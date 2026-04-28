import { auth } from "@/auth";
import { Nav } from "@/components/Nav";
import { PublicNav } from "@/components/PublicNav";
import { FeaturedRecipes } from "@/components/FeaturedRecipes";
import { SearchRecipes } from "@/components/SearchRecipes";

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-100/40 to-stone-100">
      {session ? <Nav user={session.user} /> : <PublicNav />}

      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <section className="mb-16 text-center">
          <h1 className="font-serif text-4xl font-bold tracking-tight text-amber-950 sm:text-5xl md:text-6xl">
            Recipe Journal
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-amber-800/90">
            Save recipes from the web, log when you make them, and build a personal
            cookbook. Add notes about what worked, track adjustments, and rate each
            dish—so you never forget a winning recipe.
          </p>
          {!session && (
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <a
                href="/signup"
                className="rounded-lg bg-amber-600 px-6 py-3 font-medium text-white transition hover:bg-amber-700"
              >
                Get started free
              </a>
              <a
                href="/login"
                className="rounded-lg border border-amber-300 bg-white px-6 py-3 font-medium text-amber-800 transition hover:bg-amber-50"
              >
                Sign in
              </a>
            </div>
          )}
        </section>

        <section className="mb-16">
          <h2 className="mb-2 font-serif text-2xl font-bold text-amber-950">
            How it works
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-amber-200/60 bg-white/80 p-6">
              <span className="mb-2 block font-serif text-3xl text-amber-600">1</span>
              <h3 className="font-medium text-amber-950">Add a recipe link</h3>
              <p className="mt-1 text-sm text-amber-700">
                Paste any recipe URL from your favorite sites.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200/60 bg-white/80 p-6">
              <span className="mb-2 block font-serif text-3xl text-amber-600">2</span>
              <h3 className="font-medium text-amber-950">Log & rate</h3>
              <p className="mt-1 text-sm text-amber-700">
                Add notes, star ratings, and track the date you made it.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200/60 bg-white/80 p-6">
              <span className="mb-2 block font-serif text-3xl text-amber-600">3</span>
              <h3 className="font-medium text-amber-950">Build your journal</h3>
              <p className="mt-1 text-sm text-amber-700">
                Browse your cooking history in a list or calendar view.
              </p>
            </div>
          </div>
        </section>

        <SearchRecipes />
        <FeaturedRecipes />
      </div>
    </div>
  );
}
