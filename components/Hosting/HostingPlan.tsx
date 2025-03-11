"use client";
import { useState, useRef } from "react";
import { HostingFormData } from "@/types/hosting";
import Building from "./Building";
import Button from "@/components/Button";
import { Building as BuildingType, buildingSchema } from "@/types/building";
import { Plus } from "lucide-react";

const HostingPlan = ({ hosting }: { hosting: HostingFormData }) => {
  const { title, id } = hosting;
  const [buildings, setBuildings] = useState<BuildingType[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(
    null
  );

  // Références pour accéder aux méthodes des formulaires des bâtiments
  const buildingRefsMap = useRef<Map<string, any>>(new Map());

  const registerBuildingRef = (id: string, methods: any) => {
    buildingRefsMap.current.set(id, methods);
  };

  const unregisterBuildingRef = (id: string) => {
    buildingRefsMap.current.delete(id);
  };

  const handleBuildingSubmit = (buildingData: BuildingType) => {
    try {
      // Valider les données avec Zod
      const validatedData = buildingSchema.parse(buildingData);

      // Si le bâtiment existe déjà (mise à jour)
      if (validatedData.dbId) {
        setBuildings(
          buildings.map((building) =>
            building.dbId === validatedData.dbId ? validatedData : building
          )
        );
        setSubmissionSuccess(
          `Bâtiment "${validatedData.name}" mis à jour avec succès`
        );
      } else {
        // Nouveau bâtiment
        const newBuilding = {
          ...validatedData,
          dbId: `temp-${Date.now()}`, // ID temporaire, sera remplacé lors de la sauvegarde en BDD
          hostingId: id, // Utilise l'ID de l'hébergement si disponible
        };
        setBuildings([...buildings, newBuilding]);
        setSubmissionSuccess(
          `Bâtiment "${newBuilding.name}" ajouté avec succès`
        );
      }

      // Effacer le message après 3 secondes
      setTimeout(() => {
        setSubmissionSuccess(null);
      }, 3000);
    } catch (error) {
      console.error("Erreur lors de la validation du bâtiment:", error);
      setSubmissionError("Erreur lors de la validation du bâtiment");

      // Effacer le message après 3 secondes
      setTimeout(() => {
        setSubmissionError(null);
      }, 3000);
    }
  };

  const handleRemoveBuilding = (buildingId: string) => {
    setBuildings(buildings.filter((building) => building.id !== buildingId));
    unregisterBuildingRef(buildingId);
    setSubmissionSuccess("Bâtiment supprimé avec succès");

    // Effacer le message après 3 secondes
    setTimeout(() => {
      setSubmissionSuccess(null);
    }, 3000);
  };

  const handleSubmitAllBuildings = async () => {
    setIsSubmitting(true);
    setSubmissionError(null);
    setSubmissionSuccess(null);

    try {
      // Récupérer toutes les méthodes de formulaire enregistrées
      const buildingMethods = Array.from(buildingRefsMap.current.values());

      if (buildingMethods.length === 0) {
        throw new Error("Aucun bâtiment n'a été ajouté");
      }

      // Vérifier la validité de chaque formulaire
      let hasErrors = false;
      let firstErrorBuildingIndex = -1;

      // Déclencher la validation sur chaque formulaire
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

      // Attendre que toutes les validations soient terminées
      await Promise.all(validationPromises);

      if (hasErrors) {
        setSubmissionError(
          `Veuillez corriger les erreurs dans le bâtiment ${
            firstErrorBuildingIndex + 1
          }`
        );
        return;
      }

      // Récupérer les données de tous les formulaires
      const validatedBuildings = buildingMethods.map((methods) =>
        methods.getValues()
      );

      console.log(
        "Données de tous les bâtiments validées, prêtes à être envoyées:",
        validatedBuildings
      );

      // Simulation d'une requête API (à remplacer par une vraie requête)
      await new Promise((resolve) => setTimeout(resolve, 1000));

      setSubmissionSuccess(
        "Tous les bâtiments ont été enregistrés avec succès"
      );

      // Effacer le message après 3 secondes
      setTimeout(() => {
        setSubmissionSuccess(null);
      }, 3000);
    } catch (error: any) {
      console.error("Erreur lors de la validation des bâtiments:", error);
      setSubmissionError(
        error.message ||
          "Une erreur est survenue lors de la validation des bâtiments"
      );

      // Effacer le message après 3 secondes
      setTimeout(() => {
        setSubmissionError(null);
      }, 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddNewBuilding = () => {
    // Créer un nouveau bâtiment vide
    const newBuilding: BuildingType = {
      id: `temp-${Date.now()}`,
      type: "",
      name: `Bâtiment ${buildings.length + 1}`,
      buildingNumber: buildings.length + 1,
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

    setBuildings([...buildings, newBuilding]);
  };

  console.log("buildings", buildings);

  return (
    <div className="w-full h-full flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Plan d'hébergement: {title}</h2>
        <div className="flex items-center gap-4">
          {isSubmitting && (
            <span className="text-blue-500">Traitement en cours...</span>
          )}

          <Button
            type="button"
            onClick={() => handleSubmitAllBuildings()}
            className="bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isSubmitting || buildings.length === 0}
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

      {/* Afficher les bâtiments existants */}
      {buildings.map((building, index) => (
        <div key={index} className="mb-6">
          <Building
            initialData={building}
            onSubmit={handleBuildingSubmit}
            onRemove={() => handleRemoveBuilding(building.id || "")}
            registerMethods={(methods) =>
              registerBuildingRef(building.id || "", methods)
            }
          />
        </div>
      ))}

      {buildings.length === 0 && (
        <div className="bg-gray-100 p-6 rounded-md text-center text-gray-600">
          Aucun bâtiment n'a été ajouté. Cliquez sur "Ajouter un nouveau
          bâtiment" pour commencer.
        </div>
      )}

      {/* Bouton pour ajouter un nouveau bâtiment */}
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
