import { notFound } from "next/navigation";
import { validateSession } from "@/lib/lucia";
import { getReservationById } from "@/repository/reservation/queries";
import ReservationForm from "@/components/Reservation/ReservationForm";
import ReservationActions from "@/components/Reservation/ReservationActions";
import { QuoteList } from "@/components/Quote/QuoteList";
import { FlightSearchFormData } from "@/types/reservation/flightSearch";
import { HotelSearchFormData } from "@/types/reservation/hotelSearch";
import { Reservation, Trip, Client, TemporaryClient } from "@prisma/client";

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
  flightSearchData: FlightSearchFormData | null;
  hotelSearchData: HotelSearchFormData | null;
};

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

  const typedReservation = {
    ...reservation,
    flightSearchData: reservation.flightSearchData
      ? (reservation.flightSearchData as unknown as FlightSearchFormData)
      : null,
    hotelSearchData: reservation.hotelSearchData
      ? (reservation.hotelSearchData as unknown as HotelSearchFormData)
      : null,
  } as unknown as ReservationWithRelations;

  return (
    <div className="space-y-6">
      <ReservationActions reservationId={reservation.id} />
      <ReservationForm initialData={typedReservation} />
      <QuoteList reservationId={reservation.id} />
    </div>
  );
}