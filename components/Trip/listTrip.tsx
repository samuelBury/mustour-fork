"use client";

import Link from "next/link";
import { Plus, MapPin, Calendar, Building2, User2 } from "lucide-react";
import { formatDateIntl } from "@/utils/date";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/SearchBar";
import { useEffect, useState } from "react";
import { getTrips } from "@/actions/tripActions";
import { TripSchemaData } from "@/types/trip";
import { toast } from "@/components/ui/use-toast";

// Définir un type qui assure que id est obligatoire
type TripSearchResult = TripSchemaData & { id: string };

interface ListTripProps {
  initialTrips?: TripSchemaData[];
  totalTrips?: number;
  currentPage?: number;
  pageSize?: number;
}

export default function ListTrip({
  initialTrips = [],
  totalTrips = 0,
  currentPage = 1,
  pageSize = 10,
}: ListTripProps) {
  const [trips, setTrips] = useState<TripSchemaData[]>(initialTrips);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(totalTrips);

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        setLoading(true);
        const result = await getTrips();
        if (result.success) {
          // Transformer les données pour correspondre au type attendu par setTrips
          const formattedTrips = result.data.map(
            (item: { trip: Partial<TripSchemaData> }) => ({
              ...item.trip,
              id: item.trip.id || "",
            })
          );
          setTrips(formattedTrips);
          setTotal(formattedTrips.length);
        } else {
          toast({
            title: "Erreur",
            description: "Impossible de charger les voyages",
            variant: "destructive",
          });
        }
      } catch (error) {
        toast({
          title: "Erreur",
          description: "Une erreur est survenue lors du chargement des voyages",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (initialTrips.length === 0) {
      fetchTrips();
    } else {
      setLoading(false);
    }
  }, [initialTrips]);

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
                              ? formatDateIntl(trip.startDate as Date)
                              : "N/A"}
                          </div>
                          <div className="text-xs text-gray-400">
                            {trip.endDate
                              ? formatDateIntl(trip.endDate as Date)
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
