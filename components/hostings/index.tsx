"use client";

import Link from "next/link";
import Pagination from "@/components/ui/Pagination";
import { Hosting } from "@prisma/client";
import SearchBar from "@/components/SearchBar";
import { RoomType } from "@prisma/client";

interface HostingSearchResult {
  id: string;
  title: string;
  city: string;
  country: string;
}

interface HostingsProps {
  hostings: (Hosting & { roomTypes: RoomType[] })[];
  totalHostings: number;
  currentPage: number;
  pageSize: number;
}

export default function Hostings({
  hostings,
  totalHostings,
  currentPage,
  pageSize,
}: HostingsProps) {
  return (
    <div className="container px-4 py-8 mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Liste des hébergements</h1>

        <SearchBar<HostingSearchResult>
          searchEndpoint="/api/hosting/search"
          formatLabel={(hosting) =>
            `${hosting.title} ${hosting.city} ${hosting.country}`
          }
          formatLink={(hosting) => `/dashboard/hebergement/${hosting.id}`}
        />

        <Link
          href="/dashboard/hebergement/create"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
        >
          Ajouter un hébergement
        </Link>
      </div>

      {hostings.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <p>Aucun hébergement n'a été trouvé.</p>
          <p className="mt-2">
            Vous pouvez créer un nouvel hébergement en cliquant sur le bouton
            "Ajouter un hébergement".
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hostings.map((hosting) => (
              <div
                key={hosting.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="p-6">
                  <h3 className="text-lg font-semibold mb-2">
                    {hosting.title}
                  </h3>
                  <div className="mb-4">
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      {hosting.city}, {hosting.country}
                    </p>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      {hosting.roomTypes.length} chambre(s)
                    </p>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      Type: {hosting.hostingType || "Non spécifié"}
                    </p>
                  </div>
                  <div className="flex justify-between mt-4">
                    <Link
                      href={`/dashboard/hebergement/${hosting.id}`}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium"
                    >
                      Détails
                    </Link>
                    <Link
                      href={`/dashboard/hebergement/edit/${hosting.id}`}
                      className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 text-sm font-medium"
                    >
                      Modifier
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            totalItems={totalHostings}
            itemsPerPage={pageSize}
            currentPage={currentPage}
            baseUrl="/dashboard/hebergement"
          />
        </>
      )}
    </div>
  );
}
