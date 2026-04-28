import { auth } from "@/auth";
import { Nav } from "@/components/Nav";
import { JournalView } from "@/components/JournalView";

export default async function JournalPage() {
  const session = await auth();
  if (!session?.user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-100/40 to-stone-100">
      <Nav user={session.user} />

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-serif text-3xl font-bold text-amber-950">
          My Journal
        </h1>
        <JournalView />
      </div>
    </div>
  );
}
