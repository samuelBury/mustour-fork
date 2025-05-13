"use client";

import { PlaneTakeoff } from "lucide-react";

import { Plus } from "lucide-react";
import Link from "next/link";
import { PlaneLanding } from "lucide-react";
import { formatDateIntl } from "@/utils/date";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/SearchBar";

interface Autocar {
  id: string;
  departureCity: string;
  arrivalCity: string;
  airline: string;
  autocarNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureDate: Date;
  departureTime: string;
  totalSeats: number;
}

interface AutocarsProps {
  autocars: Autocar[];
  totalAutocars: number;
  currentPage: number;
  pageSize: number;
}

export default function Autocars({
  autocars,
  totalAutocars,
  currentPage,
  pageSize,
}: AutocarsProps) {
  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Gestion des vols</h1>
        <SearchBar<Autocar>
          searchEndpoint="/api/autocar/search"
          formatLabel={(autocar) =>
            `${autocar.departureCity} ${autocar.arrivalCity} ${autocar.departureAirport} ${autocar.arrivalAirport} ${autocar.airline} ${autocar.autocarNumber}`
          }
          formatLink={(autocar) => `/dashboard/autocar/${autocar.id}`}
        />
        <Link
          href="/dashboard/autocar/add"
          className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-4 rounded-md flex items-center gap-2"
        >
          <Plus size={18} /> Ajouter un autocar
        </Link>
      </div>

      {autocars.length === 0 ? (
        <div className="bg-gray-50 p-8 rounded-lg border border-gray-200 text-center">
          <PlaneTakeoff className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">
            Aucun autocar trouvé
          </h2>
          <p className="text-gray-600 mb-6">
            Commencez par ajouter un autocar pour gérer vos trajets aériens.
          </p>
          <Link
            href="/dashboard/autocar/add"
            className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-4 rounded-md inline-flex items-center gap-2"
          >
            <Plus size={18} /> Ajouter votre premier autocar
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
                {autocars.map((autocar) => (
                  <tr key={autocar.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <PlaneTakeoff size={16} className="text-teal-600" />
                        <div>
                          <div>{autocar.departureCity}</div>
                          <div className="text-xs text-gray-400">
                            {autocar.departureAirport}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <PlaneLanding size={16} className="text-teal-600" />
                        <div>
                          <div>{autocar.arrivalCity}</div>
                          <div className="text-xs text-gray-400">
                            {autocar.arrivalAirport}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{autocar.airline}</div>
                      <div className="text-xs text-gray-400">
                        {autocar.autocarNumber}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{formatDateIntl(autocar.departureDate)}</div>
                      <div className="text-xs text-gray-400">
                        {autocar.departureTime}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {autocar.totalSeats}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <Link
                        href={`/dashboard/autocar/${autocar.id}`}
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
        totalItems={totalAutocars}
        itemsPerPage={pageSize}
        currentPage={currentPage}
        baseUrl="/dashboard/autocar"
      />
    </div>
  );
}
