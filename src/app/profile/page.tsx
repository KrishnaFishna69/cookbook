import { auth } from "@/auth";
import { Nav } from "@/components/Nav";
import { ProfileLists } from "@/components/ProfileLists";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-100/40 to-stone-100">
      <Nav user={session.user} />

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="mb-2 font-serif text-3xl font-bold text-amber-950">
          Profile
        </h1>
        <p className="mb-8 text-amber-800">
          Signed in as{" "}
          <span className="font-medium text-amber-950">{session.user.email}</span>
        </p>
        <ProfileLists />
      </div>
    </div>
  );
}
