import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import ClientSheet from "@/components/ClientSheet";

export default async function Home() {
  const { user } = await validateSession();
  if (!user) {
    redirect("/sign-in");
  }

  return (
    <main className="flex mt-20">
      <ClientSheet />
    </main>
  );
}
