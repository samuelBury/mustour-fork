import { Filter } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import { NewFolderIcon } from "@/components/icons";
import LabelBlock from "@/components/Form/LabelBlock";
import { getReservations } from "@/actions/reservationActions";
import { ReservationStatus as ReservationStatusConfig } from "@/types/reservation";
import {
  Reservation,
  Trip,
  Client,
  TemporaryClient,
  ReservationStatus,
} from "@prisma/client";
import { formatDate } from "@/utils/date";
import Link from "next/link";
import ReservationSearchInput from "@/components/Reservation/ReservationSearchInput";

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
};

interface PageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
  }>;
}

const getStatusInfo = (status: ReservationStatus) => {
  return ReservationStatusConfig[status];
};

const getClientName = (reservation: ReservationWithRelations) => {
  if (reservation.client) {
    return `${reservation.client.civility} ${reservation.client.firstName} ${reservation.client.lastName}`;
  }
  if (reservation.temporaryClient) {
    return `${reservation.temporaryClient.firstName} ${reservation.temporaryClient.lastName} (Temporaire)`;
  }
  return "Non défini";
};

export default async function ReservationsListPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const statusFilter = params.status || "all";
  const searchTerm = params.search || "";

  // Fetch reservations server-side
  const filters: {
    status?: ReservationStatus;
  } = {};
  if (statusFilter !== "all") {
    filters.status = statusFilter as ReservationStatus;
  }

  const result = await getReservations(filters);
  const reservations = result.success && result.data ? result.data : [];

  // Filter by search term server-side
  const filteredReservations = reservations.filter((reservation) => {
    if (!searchTerm) return true;

    const searchLower = searchTerm.toLowerCase();
    const clientName = reservation.client
      ? `${reservation.client.firstName} ${reservation.client.lastName}`.toLowerCase()
      : reservation.temporaryClient
      ? `${reservation.temporaryClient.firstName} ${reservation.temporaryClient.lastName}`.toLowerCase()
      : "";
    const tripName =
      `${reservation.trip.code} ${reservation.trip.name}`.toLowerCase();

    return clientName.includes(searchLower) || tripName.includes(searchLower);
  });

  return (
    <div className="container mx-auto p-6">
      <BlockTitle
        title="Réservations"
        icon={<span className="text-2xl">📋</span>}
        color="#1B4965"
        defaultFolded={false}
        rightElementOutside={
          <Link href="/dashboard/reservation/add">
            <NewFolderIcon size="lg" />
          </Link>
        }
      >
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <ReservationSearchInput initialValue={searchTerm} />
            <LabelBlock label="Statut" icon={<Filter />}>
              <div className="flex gap-2">
                <Link
                  href="/dashboard/reservation/list"
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    statusFilter === "all"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Tous
                </Link>
                <Link
                  href="?status=REQUEST"
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    statusFilter === "REQUEST"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Devis
                </Link>
                <Link
                  href="?status=QUOTE"
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    statusFilter === "QUOTE"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Réservation
                </Link>
                <Link
                  href="?status=BILLING"
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    statusFilter === "BILLING"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Facturation
                </Link>
              </div>
            </LabelBlock>
          </div>

          {/* Reservations table */}
          {filteredReservations.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <p className="text-gray-600">Aucune réservation trouvée</p>
              <Link href="/dashboard/reservation/add">
                <NewFolderIcon size="lg" />
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full bg-white rounded-lg overflow-hidden shadow-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Voyage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Client
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Prix
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredReservations.map((reservation) => {
                    const statusInfo = getStatusInfo(reservation.status);
                    return (
                      <tr
                        key={reservation.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <Link
                            href={`/dashboard/reservation/${reservation.id}`}
                            className="block"
                          >
                            {formatDate(reservation.bookingDate)}
                          </Link>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Link
                            href={`/dashboard/reservation/${reservation.id}`}
                            className="block"
                          >
                            <div className="text-sm font-medium text-gray-900">
                              {reservation.trip?.code} -{" "}
                              {reservation.trip?.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {formatDate(reservation.trip?.startDate)} -{" "}
                              {formatDate(reservation.trip?.endDate)}
                            </div>
                          </Link>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <Link
                            href={`/dashboard/reservation/${reservation.id}`}
                            className="block"
                          >
                            {getClientName(reservation)}
                          </Link>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Link
                            href={`/dashboard/reservation/${reservation.id}`}
                            className="block"
                          >
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.bgLight} ${statusInfo.textColor}`}
                            >
                              {statusInfo.label}
                            </span>
                          </Link>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <Link
                            href={`/dashboard/reservation/${reservation.id}`}
                            className="block"
                          >
                            {reservation.totalPrice
                              ? `${reservation.totalPrice.toFixed(2)} ${
                                  reservation.currency
                                }`
                              : "-"}
                          </Link>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <Link
                            href={`/dashboard/reservation/${reservation.id}`}
                            className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                          >
                            Voir
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </BlockTitle>
    </div>
  );
}
