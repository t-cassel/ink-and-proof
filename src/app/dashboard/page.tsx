import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Middleware handles the common case; this is the server-authoritative check
  if (!user) redirect("/auth/sign-in");

  async function signOut() {
    "use server";
    const supabase = createClient();
    await supabase.auth.signOut();
    redirect("/auth/sign-in");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-sm">
        <h1
          className="text-3xl tracking-tight text-stone-800"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Welcome.
        </h1>
        <p className="mt-3 text-sm text-stone-500">{user.email}</p>

        <form action={signOut} className="mt-12">
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </div>
    </main>
  );
}
