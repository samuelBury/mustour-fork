"use client";
import { useEntityAgeTypes } from "@/hooks/useEntityAgeType";
import { useState } from "react";
import useSWR from "swr";
import { searchHostings } from "@/actions/entity-age-types";
import Link from "next/link";
import { Hosting } from "@prisma/client";
import { toast } from "@/components/ui/use-toast";
import HostingSearchBar from "./components/HostingSearchBar";
import HostingList from "./components/HostingList";
import HostingAgeTypeManager from "./components/HostingAgeTypeManager";

const PageComponent = ({ params }: { params: { type: string } }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Pour l'instant, on ne gère que hosting
  if (params.type !== "hosting") {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-red-800 font-medium">Type non supporté</h2>
          <p className="text-red-600">
            Le type "{params.type}" n'est pas encore supporté. Seul "hosting"
            est disponible pour le moment.
          </p>
        </div>
      </div>
    );
  }

  const { data, isLoading } = useSWR(["hostings", searchQuery], () =>
    searchHostings(searchQuery)
  );

  const entityAgeTypeHook = useEntityAgeTypes({
    entityType: "hosting",
    entityId: selectedId || "",
    onSuccess: () => {
      toast({
        title: "Associations mises à jour",
        description:
          "Les types d'âge ont été associés à l'hébergement avec succès.",
      });
    },
  });

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleSelectHosting = (hosting: Hosting) => {
    setSelectedId(hosting.id);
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
                selectedHostingId={selectedId}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedId ? (
            <HostingAgeTypeManager
              selectedAgeTypes={entityAgeTypeHook.selectedAgeTypes}
              availableAgeTypes={entityAgeTypeHook.availableAgeTypes}
              isLoading={
                !entityAgeTypeHook.entityData || !!entityAgeTypeHook.error
              }
              isSubmitting={entityAgeTypeHook.isSubmitting}
              overlapError={entityAgeTypeHook.overlapError}
              onAddAgeType={entityAgeTypeHook.handleAddAgeType}
              onRemoveAgeType={(association) =>
                entityAgeTypeHook.handleRemoveAgeType(association.ageTypeId)
              }
              onSubmit={entityAgeTypeHook.handleSubmit}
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
};

export default PageComponent;
