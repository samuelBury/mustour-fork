"use client";
import { useState, useEffect, useCallback } from "react";
import useSWR from "swr";
import {
  getAgeTypesForHosting,
  getHostingDetails,
  updateHostingAgeTypes,
} from "@/actions/hosting-age-types";
import {
  AgeTypeBasic,
  AvailableAgeTypesResult,
  HostingAgeTypeManagerProps,
  HostingAgeTypeWithAgeType,
} from "@/types/hosting-age-types";
import { HostingAgeTypeInput } from "@/repository/hosting-age-types/mutations";
import { logger } from "@/utils/logger";

interface UseHostingAgeTypesParams
  extends Pick<HostingAgeTypeManagerProps, "hostingId" | "onSuccess"> {}

// Fonction pour vérifier si deux tranches d'âge se chevauchent
function doAgeRangesOverlap(
  minAge1: number,
  maxAge1: number,
  minAge2: number,
  maxAge2: number
): boolean {
  // Si une plage commence après que l'autre se termine, pas de chevauchement
  if (minAge1 > maxAge2 || minAge2 > maxAge1) {
    return false;
  }
  return true;
}

export function useHostingAgeTypes({
  hostingId,
  onSuccess,
}: UseHostingAgeTypesParams) {
  const [selectedAgeTypes, setSelectedAgeTypes] = useState<
    HostingAgeTypeWithAgeType[]
  >([]);
  const [availableAgeTypes, setAvailableAgeTypes] = useState<AgeTypeBasic[]>(
    []
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [overlapError, setOverlapError] = useState<string | null>(null);

  const { data: hostingData, error: hostingError } = useSWR(
    ["hosting-details", hostingId],
    () => getHostingDetails(hostingId)
  );

  const {
    data: ageTypesData,
    error: ageTypesError,
    mutate: refreshAgeTypes,
  } = useSWR(["hosting-age-types", hostingId], () =>
    getAgeTypesForHosting(hostingId)
  );

  useEffect(() => {
    if (ageTypesData?.success) {
      const result = ageTypesData.data as AvailableAgeTypesResult;
      setAvailableAgeTypes(result.available);
      setSelectedAgeTypes(result.associated);
    }
  }, [ageTypesData]);

  // Vérifier le chevauchement entre un type d'âge et la liste des types sélectionnés
  const checkOverlap = useCallback(
    (
      newAgeType: AgeTypeBasic
    ): { hasOverlap: boolean; message: string | null } => {
      // Si aucun type d'âge sélectionné, pas de chevauchement possible
      if (selectedAgeTypes.length === 0) {
        return { hasOverlap: false, message: null };
      }

      // Vérifier pour chaque type d'âge déjà sélectionné
      for (const selected of selectedAgeTypes) {
        if (
          doAgeRangesOverlap(
            newAgeType.minAge,
            newAgeType.maxAge,
            selected.ageType.minAge,
            selected.ageType.maxAge
          )
        ) {
          // Vérifier si l'un des types d'âge a outsideParentRoom activé
          const newAgeTypeHasOutside = newAgeType.outsideParentRoom === true;
          const selectedAgeTypeHasOutside =
            selected.ageType.outsideParentRoom === true;

          // Autoriser le chevauchement si l'un des deux a outsideParentRoom
          if (newAgeTypeHasOutside || selectedAgeTypeHasOutside) {
            return { hasOverlap: false, message: null };
          }

          return {
            hasOverlap: true,
            message: `Chevauchement détecté: "${newAgeType.label}" (${newAgeType.minAge}-${newAgeType.maxAge} ans) et "${selected.ageType.label}" (${selected.ageType.minAge}-${selected.ageType.maxAge} ans). Le chevauchement n'est autorisé que si l'un des types d'âge a l'option "Hors chambre parent" activée.`,
          };
        }
      }

      return { hasOverlap: false, message: null };
    },
    [selectedAgeTypes]
  );

  const handleAddAgeType = useCallback(
    (ageType: AgeTypeBasic) => {
      // Vérifier si l'ajout créerait un chevauchement
      const { hasOverlap, message } = checkOverlap(ageType);

      if (hasOverlap) {
        setOverlapError(message);
        return; // Ne pas ajouter le type d'âge qui chevauche
      }

      // Effacer toute erreur précédente
      setOverlapError(null);

      const newAssociation: HostingAgeTypeWithAgeType = {
        id: `temp-${ageType.id}`,
        ageTypeId: ageType.id,
        hostingId,
        order: selectedAgeTypes.length,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        ageType,
      };

      setSelectedAgeTypes((prev) => [...prev, newAssociation]);
      setAvailableAgeTypes((prev) => prev.filter((at) => at.id !== ageType.id));
    },
    [hostingId, selectedAgeTypes.length, checkOverlap]
  );

  const handleRemoveAgeType = useCallback(
    (ageTypeId: string) => {
      // Effacer toute erreur de chevauchement lorsqu'on supprime un type d'âge
      setOverlapError(null);

      setSelectedAgeTypes((prev) =>
        prev.filter((sat) => sat.ageTypeId !== ageTypeId)
      );
      const removed = selectedAgeTypes.find(
        (sat) => sat.ageTypeId === ageTypeId
      );
      if (removed) {
        setAvailableAgeTypes((prev) => [...prev, removed.ageType]);
      }
    },
    [selectedAgeTypes]
  );

  const handleSubmit = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const inputs: HostingAgeTypeInput[] = selectedAgeTypes.map(
        (sat, idx) => ({
          ageTypeId: sat.ageTypeId,
          order: idx,
          isActive: sat.isActive,
        })
      );
      const result = await updateHostingAgeTypes(hostingId, inputs);
      if (result.success) {
        await refreshAgeTypes();
        onSuccess();
      } else {
        logger({
          message: "Failed to update hosting age types",
          context: result.error,
        }).error();
      }
    } catch (error) {
      logger({
        message: "Failed to update hosting age types",
        context: error,
      }).error();
    } finally {
      setIsSubmitting(false);
    }
  }, [hostingId, onSuccess, refreshAgeTypes, selectedAgeTypes]);

  return {
    hostingData,
    error: hostingError || ageTypesError,
    availableAgeTypes,
    selectedAgeTypes,
    isSubmitting,
    overlapError,
    handleAddAgeType,
    handleRemoveAgeType,
    handleSubmit,
  };
}
