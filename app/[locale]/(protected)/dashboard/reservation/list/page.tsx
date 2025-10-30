"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Search, Filter } from "lucide-react";
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import { NewFolderIcon } from "@/components/icons";
import LabelBlock from "@/components/Form/LabelBlock";
import { getReservations } from "@/actions/reservationActions";
import { ReservationStatus } from "@/types/reservation";
import { Reservation, Trip, Client, TemporaryClient } from "@prisma/client";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import { formatDate } from "@/utils/date";

type ReservationWithRelations = Reservation & {
  trip: Trip;
  client: Client | null;
  temporaryClient: TemporaryClient | null;
};

const fetcher = async (url: string) => {
  const [_, statusFilter] = url.split("?status=");
  const filters: any = {};
  if (statusFilter && statusFilter !== "all") {
    filters.status = statusFilter;
  }

  const result = await getReservations(filters);
  if (result.success && result.data) {
    return result.data;
  }
  return [];
};

export default function ReservationsListPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: reservations = [], isLoading } = useSWR<
    ReservationWithRelations[]
  >(`/api/reservations?status=${statusFilter}`, fetcher);

  const filteredReservations = reservations.filter((reservation) => {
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

  const getStatusInfo = (status: keyof typeof ReservationStatus) => {
    return ReservationStatus[status];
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

  return (
    <div className="container mx-auto p-6">
      <BlockTitle
        title="Réservations"
        icon={<span className="text-2xl">📋</span>}
        color="#1B4965"
        defaultFolded={false}
        rightElementOutside={
          <Button
            variant="transparent"
            onClick={() => router.push("/dashboard/reservation/add")}
          >
            <NewFolderIcon size="lg" />
          </Button>
        }
      >
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <LabelBlock
                label="Recherche"
                icon={<Search />}
                className={{ container: "w-full" }}
              >
                <Input
                  placeholder="Rechercher par client ou voyage..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-3 py-2 outline-none"
                />
              </LabelBlock>
            </div>
            <LabelBlock label="Statut" icon={<Filter />}>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent"
                options={[
                  { value: "all", label: "Tous les statuts" },
                  { value: "REQUEST", label: "Demande" },
                  { value: "QUOTE", label: "Devis" },
                  { value: "BILLING", label: "Facturation" },
                ]}
              />
            </LabelBlock>
          </div>

          {/* Reservations table */}
          {isLoading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-600">
                Chargement des réservations...
              </p>
            </div>
          ) : filteredReservations.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <p className="text-gray-600">Aucune réservation trouvée</p>
              <Button
                variant="transparent"
                onClick={() => router.push("/dashboard/reservation/add")}
              >
                <NewFolderIcon size="lg" />
              </Button>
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
                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() =>
                          router.push(
                            `/dashboard/reservation/${reservation.id}`
                          )
                        }
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(reservation.bookingDate)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {reservation.trip.code} - {reservation.trip.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {formatDate(reservation.trip.startDate)} -{" "}
                              {formatDate(reservation.trip.endDate)}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {getClientName(reservation)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.bgLight} ${statusInfo.textColor}`}
                          >
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {reservation.totalPrice
                            ? `${reservation.totalPrice.toFixed(2)} ${
                                reservation.currency
                              }`
                            : "-"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(
                                `/dashboard/reservation/${reservation.id}`
                              );
                            }}
                          >
                            Voir
                          </Button>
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
