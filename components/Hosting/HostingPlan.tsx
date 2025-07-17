"use client";
import { useState, useRef, useEffect } from "react";
import { HostingFormData } from "@/types/hosting";
import Building from "./Building";
import Button from "@/components/Button";
import { Building as BuildingType } from "@/types/building";
import { Plus, Loader } from "lucide-react";
import useBuildings from "@/hooks/hosting/useBuildings";

const HostingPlan = ({ hosting }: { hosting: HostingFormData }) => {
  const { title, id } = hosting;
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(
    null
  );

  const buildingRefsMap = useRef<Map<string, any>>(new Map());

  const [localBuildings, setLocalBuildings] = useState<BuildingType[]>([]);

  const {
    buildings: apiBuildings,
    isLoading,
    isSubmitting,
    error: apiError,
    success: apiSuccess,
    saveBuildingsBatch,
    deleteBuilding,
    revalidate,
  } = useBuildings(id, {
    onError: (err) => {
      console.error("Erreur lors de la récupération des bâtiments:", err);
      setSubmissionError("Erreur lors de la récupération des bâtiments");
    },
  });

  const allBuildings = [...apiBuildings, ...localBuildings];

  useEffect(() => {
    if (apiError) {
      setSubmissionError(apiError);
    }
    if (apiSuccess) {
      setSubmissionSuccess(apiSuccess);
    }
  }, [apiError, apiSuccess]);

  useEffect(() => {
    const currentIds = new Set(allBuildings.map((b) => b.id || b.dbId));
    Array.from(buildingRefsMap.current.keys()).forEach((id) => {
      if (!currentIds.has(id)) {
        buildingRefsMap.current.delete(id);
      }
    });
  }, [allBuildings]);

  const registerBuildingRef = (id: string, methods: any) => {
    buildingRefsMap.current.set(id, methods);
  };

  const unregisterBuildingRef = (id: string) => {
    buildingRefsMap.current.delete(id);
  };

  const handleRemoveBuilding = async (buildingId: string) => {
    const buildingToRemove = allBuildings.find(
      (b) => b.id === buildingId || b.dbId === buildingId
    );

    if (!buildingToRemove) {
      setSubmissionError("Bâtiment non trouvé");
      return;
    }

    if (buildingId.startsWith("temp-") || !buildingToRemove.dbId) {
      setLocalBuildings(localBuildings.filter((b) => b.id !== buildingId));
      setSubmissionSuccess("Bâtiment supprimé localement");
    } else {
      const success = await deleteBuilding(buildingToRemove.dbId);

      if (!success) {
        setSubmissionError("Erreur lors de la suppression du bâtiment");
      }
    }

    unregisterBuildingRef(buildingId);

    setTimeout(() => {
      setSubmissionSuccess(null);
      setSubmissionError(null);
    }, 3000);
  };

  const handleSubmitAllBuildings = async () => {
    setSubmissionError(null);
    setSubmissionSuccess(null);

    try {
      const buildingMethods = Array.from(buildingRefsMap.current.values());

      if (buildingMethods.length === 0) {
        throw new Error("Aucun bâtiment n'a été ajouté");
      }

      let hasErrors = false;
      let firstErrorBuildingIndex = -1;

      const validationPromises = buildingMethods.map((methods, index) => {
        return new Promise<boolean>((resolve) => {
          methods.trigger().then((isValid: boolean) => {
            if (!isValid && firstErrorBuildingIndex === -1) {
              firstErrorBuildingIndex = index;
              hasErrors = true;
            }
            resolve(isValid);
          });
        });
      });

      await Promise.all(validationPromises);

      if (hasErrors) {
        setSubmissionError(
          `Veuillez corriger les erreurs dans le bâtiment ${
            firstErrorBuildingIndex + 1
          }`
        );

        const buildingElement = document.getElementById(
          `building-${firstErrorBuildingIndex}`
        );
        if (buildingElement) {
          buildingElement.scrollIntoView({ behavior: "smooth" });
        }

        return;
      }

      const allFormData = buildingMethods.map((methods) => methods.getValues());

      const success = await saveBuildingsBatch(allFormData);

      if (!success) {
        return;
      }

      revalidate();

      setLocalBuildings([]);
    } catch (error: Error | unknown) {
      console.error("Erreur lors de l'enregistrement des bâtiments:", error);
      setSubmissionError(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue lors de l'enregistrement des bâtiments"
      );
    }
  };

  const handleAddNewBuilding = () => {
    const newBuilding: BuildingType = {
      id: `temp-${Date.now()}`,
      type: "",
      name: `Bâtiment ${allBuildings.length + 1}`,
      buildingNumber: allBuildings.length + 1,
      totalRooms: 1,
      floorsCount: 1,
      floors: [
        {
          number: 1,
          side: "left" as const,
          roomsCount: 1,
          corridorsCount: 1,
          corridors: [],
          connectingRooms: [],
        },
      ],
      hostingId: id,
    };

    setLocalBuildings([...localBuildings, newBuilding]);
  };

  const getAllBuildingsData = () => {
    return Array.from(buildingRefsMap.current.values()).map((methods) =>
      methods.getValues()
    );
  };

  if (isLoading) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-blue-500" />
        <span className="ml-3 text-lg">Chargement des bâtiments...</span>
      </div>
    );
  }

  if (apiError && !allBuildings.length) {
    return (
      <div className="w-full p-6 bg-red-50 rounded-md">
        <h3 className="text-lg font-semibold text-red-600 mb-2">
          Erreur de chargement
        </h3>
        <p className="text-red-500">
          Impossible de charger les bâtiments. Veuillez réessayer plus tard.
        </p>
        <Button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 bg-red-500 text-white hover:bg-red-600"
        >
          Réessayer
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Plan d'hébergement: {title}</h2>
        <div className="flex items-center gap-4">
          {isSubmitting && (
            <span className="text-blue-500 flex items-center">
              <Loader className="w-4 h-4 animate-spin mr-2" />
              Traitement en cours...
            </span>
          )}

          <Button
            type="button"
            onClick={() => handleSubmitAllBuildings()}
            className="bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isSubmitting || allBuildings.length === 0}
          >
            Enregistrer tous les bâtiments
          </Button>
        </div>
      </div>

      {submissionSuccess && (
        <div className="p-3 bg-green-100 border border-green-400 text-green-700 rounded">
          {submissionSuccess}
        </div>
      )}

      {submissionError && (
        <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {submissionError}
        </div>
      )}

      {allBuildings.map((building, index) => (
        <div key={building.id || building.dbId || index} className="mb-6">
          <Building
            index={index}
            initialData={building}
            onRemove={() =>
              handleRemoveBuilding(building.id || building.dbId || "")
            }
            registerMethods={(methods) =>
              registerBuildingRef(building.id || building.dbId || "", methods)
            }
            getAllBuildingsData={getAllBuildingsData}
          />
        </div>
      ))}

      {allBuildings.length === 0 && (
        <div className="bg-gray-100 p-6 rounded-md text-center text-gray-600">
          Aucun bâtiment n'a été ajouté. Cliquez sur "Ajouter un nouveau
          bâtiment" pour commencer.
        </div>
      )}

      <div className="flex items-center justify-end gap-4">
        {isSubmitting && (
          <span className="text-blue-500 flex items-center">
            <Loader className="w-4 h-4 animate-spin mr-2" />
            Traitement en cours...
          </span>
        )}

        <Button
          type="button"
          onClick={() => handleSubmitAllBuildings()}
          className="bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isSubmitting || allBuildings.length === 0}
        >
          Enregistrer tous les bâtiments
        </Button>
      </div>

      <div className="flex justify-center mt-4">
        <Button
          type="button"
          onClick={handleAddNewBuilding}
          className="flex items-center gap-2 bg-green-500 text-white hover:bg-green-600"
        >
          <Plus size={20} />
          Ajouter un nouveau bâtiment
        </Button>
      </div>
    </div>
  );
};

export default HostingPlan;
