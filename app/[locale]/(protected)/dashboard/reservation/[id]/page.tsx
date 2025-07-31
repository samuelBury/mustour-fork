import { notFound } from "next/navigation";
import { validateSession } from "@/lib/lucia";
import { getReservationById } from "@/repository/reservation/queries";
import ReservationForm from "@/components/Reservation/ReservationForm";
import ReservationActions from "@/components/Reservation/ReservationActions";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ReservationDetailPage({ params }: PageProps) {
  const { id } = await params;
  const { user } = await validateSession();
  
  if (!user?.organizationId) {
    notFound();
  }

  const reservation = await getReservationById(id, user.organizationId);
  
  if (!reservation) {
    notFound();
  }

  return (
    <div>
      <ReservationActions reservationId={reservation.id} />
      <ReservationForm 
        initialData={reservation}
      />
    </div>
  );
}