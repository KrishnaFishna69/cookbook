import { auth } from "@/auth";
import { Nav } from "@/components/Nav";
import { AddReviewForm } from "@/components/AddReviewForm";

export default async function AddReviewPage() {
  const session = await auth();
  if (!session?.user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-100/40 to-stone-100">
      <Nav user={session.user} />

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-serif text-3xl font-bold text-amber-950">
          Add review
        </h1>
        <AddReviewForm />
      </div>
    </div>
  );
}
