"use client";
import { useEntityAgeTypes } from "@/hooks/useEntityAgeType";
import { useState } from "react";
import useSWR from "swr";
import { searchHostings } from "@/actions/entity-age-types";
import Link from "next/link";
import { Hosting } from "@prisma/client";
import { toast } from "@/components/ui/use-toast";
import { EntityType, Flight } from "@/types/hosting-age-types";
import HostingSearchBar from "./components/HostingSearchBar";
import EntityList from "./components/EntityList";
import EntityAgeTypeManager from "./components/EntityAgeTypeManager";

const PageComponent = ({ params }: { params: { type: string } }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Valider le type d'entité
  if (!["hosting", "flight"].includes(params.type)) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h2 className="text-red-800 font-medium">Type non supporté</h2>
          <p className="text-red-600">
            Le type "{params.type}" n'est pas supporté. Types disponibles:
            "hosting", "flight".
          </p>
        </div>
      </div>
    );
  }

  const entityType = params.type as EntityType;

  // Pour l'instant, la recherche ne fonctionne que pour les hostings
  // TODO: Ajouter une fonction de recherche générique
  const { data, isLoading } = useSWR(
    entityType === "hosting" ? ["hostings", searchQuery] : null,
    () => searchHostings(searchQuery)
  );

  const entityAgeTypeHook = useEntityAgeTypes({
    entityType,
    entityId: selectedId || "",
    onSuccess: () => {
      toast({
        title: "Associations mises à jour",
        description: `Les types d'âge ont été associés au ${
          entityType === "hosting" ? "hébergement" : "vol"
        } avec succès.`,
      });
    },
  });

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleSelectEntity = (entity: Hosting | Flight) => {
    setSelectedId(entity.id);
  };

  const entityLabels = {
    hosting: { singular: "hébergement", plural: "hébergements" },
    flight: { singular: "vol", plural: "vols" },
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-8">
          <h1 className="text-2xl font-semibold">
            Associer les Types d'Âge aux {entityLabels[entityType].plural}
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
          {entityType === "hosting" ? (
            <div className="bg-white rounded-lg shadow p-4">
              <HostingSearchBar onSearch={handleSearch} />
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-gray-500 text-center">
                La recherche de {entityLabels[entityType].plural} n'est pas
                encore implémentée.
              </p>
            </div>
          )}
          <div className="mt-4">
            <EntityList
              entities={data?.success ? data.data : []}
              isLoading={isLoading}
              onSelectEntity={handleSelectEntity}
              selectedEntityId={selectedId}
              entityType={entityType}
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedId ? (
            <EntityAgeTypeManager
              entityType={entityType}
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
                Veuillez sélectionner un {entityLabels[entityType].singular}{" "}
                dans la liste pour gérer ses associations avec les types d'âge.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PageComponent;
