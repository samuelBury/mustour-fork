"use client";

import Link from "next/link";
import Image from "next/image";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "../SearchBar";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { buildReference } from "@/lib/reference";

interface BaseClient {
  id: string;
  reference: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  photo: string;
  prefix: string;
  fetishNumber: number;
  year: number;
  startNumber: number;
  familyNumber: number;
}

// Le nouveau type Client reçoit désormais clientsAdjoints au lieu de paying_for
interface Client extends BaseClient {
  clientsAdjoints: BaseClient[];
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
  const [expandedClients, setExpandedClients] = useState<Set<string>>(
    new Set()
  );

  const toggleClientExpansion = (clientId: string) => {
    setExpandedClients((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(clientId)) {
        newSet.delete(clientId);
      } else {
        newSet.add(clientId);
      }
      return newSet;
    });
  };

  const renderClientRow = (
    client: Client | BaseClient,
    isAdjoint = false,
    mainClientIndex?: number
  ) => (
    <tr
      key={client.id}
      className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${
        isAdjoint
          ? "bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400 dark:border-blue-500"
          : mainClientIndex !== undefined && mainClientIndex % 2 === 1
          ? "bg-blue-50 dark:bg-blue-900/20"
          : ""
      }`}
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          {/* Bouton d'expansion seulement sur les clients principaux qui ont au moins un adjoint */}
          {!isAdjoint &&
            "clientsAdjoints" in client &&
            client.clientsAdjoints.length > 0 && (
              <div className="flex items-center mr-2">
                <button
                  onClick={() => toggleClientExpansion(client.id)}
                  className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  {expandedClients.has(client.id) ? (
                    <ChevronDownIcon className="h-4 w-4" />
                  ) : (
                    <ChevronRightIcon className="h-4 w-4" />
                  )}
                </button>
                <span className="ml-1 text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-600 px-2 py-1 rounded-full">
                  {client.clientsAdjoints.length}
                </span>
              </div>
            )}

          {/* Petite flèche pour indiquer un client adjoint */}
          {isAdjoint && (
            <div className="mr-2 pl-6 text-blue-500 dark:text-blue-400 font-bold">
              └─
            </div>
          )}

          {client.photo ? (
            <Image
              src={client.photo}
              alt={client.lastName}
              width={50}
              height={50}
              className="rounded-full aspect-square object-cover border-2 border-gray-200 dark:border-gray-700 shadow-sm"
            />
          ) : (
            <Image
              src="/images/profil.jpg"
              alt="Default Avatar"
              width={50}
              height={50}
              className="rounded-full aspect-square object-cover border-2 border-gray-200 dark:border-gray-700 shadow-sm"
            />
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div
          className={`text-sm font-medium ${
            isAdjoint
              ? "text-blue-700 dark:text-blue-300"
              : "text-gray-900 dark:text-white"
          }`}
        >
          {buildReference({
            prefix: client.prefix,
            fetishNumber: client.fetishNumber,
            year: client.year,
            startNumber: client.startNumber,
          })}
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {client.familyNumber}
          </span>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div
          className={`text-sm font-medium ${
            isAdjoint
              ? "text-blue-700 dark:text-blue-300"
              : "text-gray-900 dark:text-white"
          }`}
        >
          {client.lastName} {client.firstName}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div
          className={`text-lg ${
            isAdjoint
              ? "text-blue-600 dark:text-blue-400"
              : "text-gray-500 dark:text-gray-300"
          }`}
        >
          {client.email || "N/A"}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div
          className={`text-sm ${
            isAdjoint
              ? "text-blue-600 dark:text-blue-400"
              : "text-gray-500 dark:text-gray-300"
          }`}
        >
          {client.phone || "N/A"}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div
          className={`text-sm ${
            isAdjoint
              ? "text-blue-600 dark:text-blue-400"
              : "text-gray-500 dark:text-gray-300"
          }`}
        >
          {client.country || "N/A"}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
        <Link
          href={`/dashboard/clients/${client.id}`}
          className={`mr-3 ${
            isAdjoint
              ? "text-blue-700 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
              : "text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
          }`}
        >
          Détails
        </Link>
      </td>
    </tr>
  );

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
                      Référence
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
                  {clients
                    .map((client, index) => [
                      renderClientRow(client, false, index),
                      ...(expandedClients.has(client.id)
                        ? client.clientsAdjoints.map((adj) =>
                            renderClientRow(adj, true)
                          )
                        : []),
                    ])
                    .flat()}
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
