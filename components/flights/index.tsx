"use client";

import { PlaneTakeoff } from "lucide-react";

import { Plus } from "lucide-react";
import Link from "next/link";
import { PlaneLanding } from "lucide-react";
import { formatDateIntl } from "@/utils/date";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/SearchBar";

interface Flight {
  id: string;
  departureCity: string;
  arrivalCity: string;
  transportCompany: string;
  transportNumber: string;
  departureLocation: string;
  arrivalLocation: string;
  departureDate: Date;
  departureTime: string;
  totalSeats: number;
}

interface FlightsProps {
  flights: Flight[];
  totalFlights: number;
  currentPage: number;
  pageSize: number;
}

export default function Flights({
  flights,
  totalFlights,
  currentPage,
  pageSize,
}: FlightsProps) {
  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Gestion des vols</h1>
        <SearchBar<Flight>
          searchEndpoint="/api/flight/search"
          formatLabel={(flight) =>
            `${flight.departureCity} ${flight.arrivalCity} ${flight.departureLocation} ${flight.arrivalLocation} ${flight.transportCompany} ${flight.transportNumber}`
          }
          formatLink={(flight) => `/dashboard/flight/${flight.id}`}
        />
        <Link
          href="/dashboard/flight/add"
          className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-4 rounded-md flex items-center gap-2"
        >
          <Plus size={18} /> Ajouter un vol
        </Link>
      </div>

      {flights.length === 0 ? (
        <div className="bg-gray-50 p-8 rounded-lg border border-gray-200 text-center">
          <PlaneTakeoff className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">
            Aucun vol trouvé
          </h2>
          <p className="text-gray-600 mb-6">
            Commencez par ajouter un vol pour gérer vos trajets aériens.
          </p>
          <Link
            href="/dashboard/flight/add"
            className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-4 rounded-md inline-flex items-center gap-2"
          >
            <Plus size={18} /> Ajouter votre premier vol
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
                    Départ
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Arrivée
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Compagnie
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Places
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
                {flights.map((flight) => (
                  <tr key={flight.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <PlaneTakeoff size={16} className="text-teal-600" />
                        <div>
                          <div>{flight.departureCity}</div>
                          <div className="text-xs text-gray-400">
                            {flight.departureLocation}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <PlaneLanding size={16} className="text-teal-600" />
                        <div>
                          <div>{flight.arrivalCity}</div>
                          <div className="text-xs text-gray-400">
                            {flight.arrivalLocation}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{flight.transportCompany}</div>
                      <div className="text-xs text-gray-400">
                        {flight.transportNumber}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{formatDateIntl(flight.departureDate)}</div>
                      <div className="text-xs text-gray-400">
                        {flight.departureTime}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {flight.totalSeats}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <Link
                        href={`/dashboard/flight/${flight.id}`}
                        className="text-amber-600 hover:text-amber-900"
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
        totalItems={totalFlights}
        itemsPerPage={pageSize}
        currentPage={currentPage}
        baseUrl="/dashboard/flight"
      />
    </div>
  );
}
