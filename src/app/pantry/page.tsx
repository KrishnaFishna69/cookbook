import { Nav } from "@/components/Nav";
import { PublicNav } from "@/components/PublicNav";
import { PantryMatchPanel } from "@/components/PantryMatchPanel";
import { auth } from "@/auth";

export default async function PantryPage() {
  const session = await auth();
  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-100/40 to-stone-100">
      {session ? <Nav user={session.user} /> : <PublicNav />}
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-3xl font-bold text-amber-950">
          Pantry match
        </h1>
        <p className="mt-2 text-amber-800">
          Enter what you have at home. We score every community recipe by how well
          your pantry covers the ingredient list (fuzzy matching + optional ML
          similarity), then boost popular, highly rated dishes.
        </p>
        <div className="mt-8">
          <PantryMatchPanel />
        </div>
      </div>
    </div>
  );
}
