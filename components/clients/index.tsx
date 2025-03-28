"use client";

import Link from "next/link";
import Image from "next/image";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "../SearchBar";

interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  photo: string;
}

interface ClientsProps {
  clients: Client[];
  totalClients: number;
  currentPage: number;
  pageSize: number;
  hasCreateClientFeature: boolean;
}
export default function Clients({
  clients,
  totalClients,
  currentPage,
  pageSize,
  hasCreateClientFeature,
}: ClientsProps) {
  return (
    <div className="container px-4 py-8 mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Liste des clients</h1>

        <SearchBar<Client>
          searchEndpoint="/api/client/search"
          formatLabel={(client) =>
            `${client.lastName} ${client.firstName} ${client.email} ${client.phone}`
          }
          formatLink={(client) => `/dashboard/clients/${client.id}`}
        />

        {hasCreateClientFeature && (
          <Link
            href="/dashboard/clients/new-client"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
          >
            Ajouter un client
          </Link>
        )}
      </div>

      {clients.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <p>Aucun client n'a été trouvé.</p>
          {hasCreateClientFeature && (
            <p className="mt-2">
              Vous pouvez créer un nouveau client en cliquant sur le bouton
              "Ajouter un client".
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Photo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Nom
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Téléphone
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Pays
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {clients.map((client) => (
                    <tr
                      key={client.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {client.photo && (
                            <Image
                              src={client.photo}
                              alt={client.lastName}
                              width={50}
                              height={50}
                              className="rounded-full aspect-square object-cover border-2 border-gray-200 dark:border-gray-700 shadow-sm"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {client.lastName} {client.firstName}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-300">
                          {client.email || "N/A"}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-300">
                          {client.phone || "N/A"}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500 dark:text-gray-300">
                          {client.country || "N/A"}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          href={`/dashboard/clients/${client.id}`}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 mr-3"
                        >
                          Détails
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            totalItems={totalClients}
            itemsPerPage={pageSize}
            currentPage={currentPage}
            baseUrl="/dashboard/clients"
          />
        </>
      )}
    </div>
  );
}
