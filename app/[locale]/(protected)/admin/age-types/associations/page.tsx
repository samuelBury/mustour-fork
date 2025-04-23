"use client";

import { useState } from "react";
import { toast } from "@/components/ui/use-toast";
import { searchHostings } from "@/actions/hosting-age-types/hosting-age-types";
import useSWR from "swr";
import { Hosting } from "@/types/hosting-age-types";
import HostingSearchBar from "./components/HostingSearchBar";
import HostingList from "./components/HostingList";
import HostingAgeTypeManager from "./components/HostingAgeTypeManager";
import Link from "next/link";

export default function HostingAgeTypeAssociationsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedHostingId, setSelectedHostingId] = useState<string | null>(
    null
  );

  const { data, isLoading } = useSWR(["hostings", searchQuery], () =>
    searchHostings(searchQuery)
  );

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleSelectHosting = (hosting: Hosting) => {
    setSelectedHostingId(hosting.id);
  };

  const handleAssociationUpdate = () => {
    toast({
      title: "Associations mises à jour",
      description:
        "Les types d'âge ont été associés à l'hébergement avec succès.",
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-8">
          <h1 className="text-2xl font-semibold">
            Associer les Types d'Âge aux Hébergements
          </h1>
          <Link
            href="/admin/age-types"
            className="text-teal-600 hover:text-teal-800 underline text-sm"
          >
            Retour à la gestion des types d'âge
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-lg shadow p-4">
            <HostingSearchBar onSearch={handleSearch} />

            <div className="mt-4">
              <HostingList
                hostings={data?.success ? data.data : []}
                isLoading={isLoading}
                onSelectHosting={handleSelectHosting}
                selectedHostingId={selectedHostingId}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedHostingId ? (
            <HostingAgeTypeManager
              hostingId={selectedHostingId}
              onSuccess={handleAssociationUpdate}
            />
          ) : (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <p className="text-gray-500">
                Veuillez sélectionner un hébergement dans la liste pour gérer
                ses associations avec les types d'âge.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
