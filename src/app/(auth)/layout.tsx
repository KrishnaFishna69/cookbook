import { PublicNav } from "@/components/PublicNav";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-100/40 to-stone-100">
      <PublicNav />
      {children}
    </div>
  );
}
