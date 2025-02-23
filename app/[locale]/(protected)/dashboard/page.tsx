import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import ClientSheet from "@/components/ClientSheet";
import Button from "@/components/Button";
import Link from "next/link";

export default async function Home() {
  const { user } = await validateSession();
  if (!user) {
    redirect("/sign-in");
  }

  return (
    <div className="flex flex-col gap-4">
      <Button variant="primary" className="w-fit">
        <Link href="/dashboard/clients">Clients</Link>
      </Button>

      <Button variant="primary" className="w-fit">
        <Link href="/dashboard/clients/new-client">Nouveau client</Link>
      </Button>
    </div>
  );
}
