"use client";

import { useState, useEffect } from "react";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import TagInput from "@/components/Form/TagInput";
import useUnsavedChangesWarning from "@/hooks/globals/useUnsaveChangeWarning";
import {
  AVAILABLE_ROOM_CAPACITIES,
  getRoomCapacityLabel,
} from "@/app/constants/roomCapacity";
import type { ReservationConfig } from "@/types/reservationSettings";

interface ReservationConfigFormProps {
  initialConfig: ReservationConfig;
}

const ReservationConfigForm: React.FC<ReservationConfigFormProps> = ({
  initialConfig,
}) => {
  // État pour les capacités de chambres (Map: capacity -> enabled)
  const [roomCapacities, setRoomCapacities] = useState<Map<number, boolean>>(
    () => {
      const map = new Map<number, boolean>();
      // Initialiser toutes les capacités à false
      AVAILABLE_ROOM_CAPACITIES.forEach((capacity) => {
        map.set(capacity, false);
      });
      // Activer celles qui sont dans la config initiale
      initialConfig.roomCapacities.forEach((item) => {
        map.set(item.capacity, item.enabled);
      });
      return map;
    }
  );

  // État pour les catégories de suites (array de labels)
  const [suiteCategories, setSuiteCategories] = useState<string[]>(
    initialConfig.suiteCategories
      .filter((cat) => cat.enabled)
      .map((cat) => cat.label)
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Vérifier si les données ont changé
  useEffect(() => {
    // Comparer les capacités
    const currentCapacities = Array.from(roomCapacities.entries());
    const initialCapacitiesMap = new Map<number, boolean>();
    AVAILABLE_ROOM_CAPACITIES.forEach((capacity) => {
      initialCapacitiesMap.set(capacity, false);
    });
    initialConfig.roomCapacities.forEach((item) => {
      initialCapacitiesMap.set(item.capacity, item.enabled);
    });

    const capacitiesChanged =
      JSON.stringify(currentCapacities) !==
      JSON.stringify(Array.from(initialCapacitiesMap.entries()));

    // Comparer les catégories de suites
    const initialSuiteLabels = initialConfig.suiteCategories
      .filter((cat) => cat.enabled)
      .map((cat) => cat.label)
      .sort();
    const currentSuiteLabels = [...suiteCategories].sort();

    const suitesChanged =
      JSON.stringify(initialSuiteLabels) !== JSON.stringify(currentSuiteLabels);

    setIsDirty(capacitiesChanged || suitesChanged);
  }, [roomCapacities, suiteCategories, initialConfig]);

  // Utiliser le hook pour prévenir la fermeture accidentelle
  useUnsavedChangesWarning({ isDirty });

  const handleCapacityToggle = (capacity: number) => {
    setRoomCapacities((prev) => {
      const newMap = new Map(prev);
      newMap.set(capacity, !prev.get(capacity));
      return newMap;
    });
  };

  const handleSave = async () => {
    setIsLoading(true);

    try {
      // Préparer les données pour l'API
      const payload = {
        roomCapacities: AVAILABLE_ROOM_CAPACITIES.map((capacity) => ({
          capacity,
          enabled: roomCapacities.get(capacity) || false,
        })).filter((item) => item.enabled), // Envoyer seulement les capacités activées
        suiteCategories: suiteCategories.map((label) => ({
          label,
          enabled: true,
        })),
      };

      const response = await fetch("/api/settings/reservation-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Une erreur est survenue");
      }

      toast({
        title: "Succès",
        description: "Configuration sauvegardée avec succès.",
      });

      setIsDirty(false);
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder la configuration",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 p-6 border rounded-lg shadow-md">
      <h1 className="text-2xl font-bold">
        Configuration des types de chambres pour réservations individuelles
      </h1>

      {/* Section 1 : Capacités de chambres (checkboxes) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold mb-2">
            Types de chambres par capacité
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Sélectionnez les capacités de chambres disponibles pour les
            réservations individuelles. Les labels sont générés automatiquement
            (1 = Individuelle, 2 = Double, etc.)
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {AVAILABLE_ROOM_CAPACITIES.map((capacity) => (
            <label
              key={capacity}
              className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
            >
              <input
                type="checkbox"
                checked={roomCapacities.get(capacity) || false}
                onChange={() => handleCapacityToggle(capacity)}
                className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium">
                {capacity} - {getRoomCapacityLabel(capacity)}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Section 2 : Catégories de suites (TagInput) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold mb-2">Catégories de suites</h2>
          <p className="text-sm text-gray-600 mb-4">
            Définissez les catégories de suites disponibles (ex: Suite, Suite
            Royale, Suite Présidentielle). Ces labels personnalisés seront
            proposés lors des réservations individuelles.
          </p>
        </div>

        <TagInput
          value={suiteCategories}
          onChange={setSuiteCategories}
          placeholder="Ex: Suite, Suite Royale, Suite Présidentielle..."
        />
      </div>

      {/* Bouton de sauvegarde global */}
      <div className="pt-4 border-t">
        <Button
          onClick={handleSave}
          disabled={isLoading || !isDirty}
          className="w-full md:w-auto"
        >
          {isLoading ? "Enregistrement..." : "Enregistrer la configuration"}
        </Button>
        {isDirty && (
          <p className="text-sm text-orange-600 mt-2">
            Vous avez des modifications non sauvegardées
          </p>
        )}
      </div>
    </div>
  );
};

export default ReservationConfigForm;
