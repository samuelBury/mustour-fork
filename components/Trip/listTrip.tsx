"use client";

import Link from "next/link";
import { Plus, MapPin, Calendar, Building2, User2 } from "lucide-react";
import { formatDateIntl } from "@/utils/date";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/SearchBar";
import { getTrips } from "@/actions/tripActions";
import { TripSchemaData } from "@/types/trip";
import { toast } from "@/components/ui/use-toast";
import useSWR from "swr";

// Définir un type qui assure que id est obligatoire
type TripSearchResult = TripSchemaData & { id: string };

interface ListTripProps {
  initialTrips?: TripSchemaData[];
  currentPage?: number;
  pageSize?: number;
}

export default function ListTrip({
  initialTrips = [],
  currentPage = 1,
  pageSize = 10,
}: ListTripProps) {
  // Fetcher pour SWR
  const fetcher = async () => {
    const result = await getTrips();
    if (!result.success) {
      throw new Error(result.error || "Impossible de charger les voyages");
    }

    // Les données viennent formatées avec trip.startDate et trip.endDate en string depuis formatTripData
    // On doit convertir les dates string en objets Date pour correspondre au type TripSchemaData
    return result.data;
  };

  // Utiliser useSWR avec les données initiales comme fallback
  const { data: trips = initialTrips, isLoading } = useSWR(
    initialTrips.length === 0 ? "/api/trips" : null, // Seulement faire le fetch si pas de données initiales
    fetcher
  );

  const loading = isLoading && initialTrips.length === 0;
  const total = trips.length;

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Gestion des Voyages</h1>
        <SearchBar<TripSearchResult>
          searchEndpoint="/api/trips/search"
          formatLabel={(trip) =>
            `${trip.code} ${trip.name} ${trip.companyName || ""} ${
              trip.city || ""
            } ${trip.country || ""}`
          }
          formatLink={(trip) => `/dashboard/trip/${trip.id}`}
        />
        <Link
          href="/dashboard/trip/add"
          className="bg-[#1B4965] hover:bg-[#0d3854] text-white font-bold py-2 px-4 rounded-md flex items-center gap-2"
        >
          <Plus size={18} /> Ajouter un voyage
        </Link>
      </div>

      {loading ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p>Chargement des voyages...</p>
        </div>
      ) : trips.length === 0 ? (
        <div className="bg-gray-50 p-8 rounded-lg border border-gray-200 text-center">
          <MapPin className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">
            Aucun voyage trouvé
          </h2>
          <p className="text-gray-600 mb-6">
            Commencez par ajouter un voyage pour gérer vos déplacements.
          </p>
          <Link
            href="/dashboard/trip/add"
            className="bg-[#1B4965] hover:bg-[#0d3854] text-white font-bold py-2 px-4 rounded-md inline-flex items-center gap-2"
          >
            <Plus size={18} /> Ajouter votre premier voyage
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Code
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Nom
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Société
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Destination
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Période
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Hébergement
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {trips.map((trip) => (
                  <tr key={trip.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {trip.code}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {trip.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <Building2 size={16} className="text-[#1B4965]" />
                        <div>
                          <div>{trip.companyName || "N/A"}</div>
                          <div className="text-xs text-gray-400">
                            {trip.responsibleName || "Non spécifié"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <MapPin size={16} className="text-[#1B4965]" />
                        <div>
                          <div>{trip.city || "N/A"}</div>
                          <div className="text-xs text-gray-400">
                            {trip.country || "Non spécifié"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-[#1B4965]" />
                        <div>
                          <div>
                            {trip.startDate
                              ? formatDateIntl(
                                  trip.startDate instanceof Date
                                    ? trip.startDate
                                    : new Date(trip.startDate)
                                )
                              : "N/A"}
                          </div>
                          <div className="text-xs text-gray-400">
                            {trip.endDate
                              ? formatDateIntl(
                                  trip.endDate instanceof Date
                                    ? trip.endDate
                                    : new Date(trip.endDate)
                                )
                              : "N/A"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <User2 size={16} className="text-[#1B4965]" />
                        <div>
                          <div>{trip.hostingType || "N/A"}</div>
                          <div className="text-xs text-gray-400">
                            {trip.hostingName || "Non spécifié"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <Link
                        href={`/dashboard/trip/${trip.id}`}
                        className="text-[#EF6D00] hover:text-[#d86400]"
                      >
                        Modifier
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        totalItems={total}
        itemsPerPage={pageSize}
        currentPage={currentPage}
        baseUrl="/dashboard/trip"
      />
    </div>
  );
}
