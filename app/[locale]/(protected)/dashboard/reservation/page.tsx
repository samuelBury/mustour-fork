import { getCurrentUser } from "@/lib/lucia";
import ReservationPageClient from "./ReservationPageClient";

interface PageProps {
  searchParams: Promise<{
    mode?: string;
    tripId?: string;
  }>;
}

export default async function NewReservationPage({ searchParams }: PageProps) {
  const user = await getCurrentUser();
  const { mode, tripId } = await searchParams;

  if (!user?.organizationId) {
    return <div>Unauthorized</div>;
  }

  return (
    <ReservationPageClient
      organizationId={user.organizationId}
      initialMode={mode as "individual" | "group" | undefined}
      initialTripId={tripId}
    />
  );
}
