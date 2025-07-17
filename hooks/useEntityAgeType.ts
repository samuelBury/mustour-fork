"use client";
import { useState, useCallback, useMemo } from "react";
import useSWR from "swr";
import {
  getAgeTypesForEntity,
  getEntityDetails,
  updateEntityAgeTypes,
} from "@/actions/entity-age-types";
import {
  EntityType,
  FlightAgeTypeWithAgeType,
  HostingAgeTypeWithAgeType,
} from "@/types/hosting-age-types";
import {
  AgeTypeBasic,
  AvailableAgeTypesResult,
  EntityAgeTypeWithAgeType,
  EntityAgeTypeInput,
} from "@/types/hosting-age-types";
import { logger } from "@/utils/logger";

// Types génériques

interface UseEntityAgeTypesParams {
  entityType: EntityType;
  entityId: string;
  onSuccess: () => void;
}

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

export function useEntityAgeTypes({
  entityType,
  entityId,
  onSuccess,
}: UseEntityAgeTypesParams) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [overlapError, setOverlapError] = useState<string | null>(null);
  const [localSelectedIds, setLocalSelectedIds] = useState<string[]>([]);
  const [localRemovedIds, setLocalRemovedIds] = useState<string[]>([]);

  const { data: entityData, error: entityError } = useSWR(
    [`${entityType}-details`, entityId],
    () => getEntityDetails(entityType, entityId)
  );

  const {
    data: ageTypesData,
    error: ageTypesError,
    mutate: refreshAgeTypes,
  } = useSWR([`${entityType}-age-types`, entityId], () =>
    getAgeTypesForEntity(entityType, entityId)
  );

  // Calculer les données avec useMemo
  const { availableAgeTypes, selectedAgeTypes } = useMemo(() => {
    if (!ageTypesData?.success) {
      return { availableAgeTypes: [], selectedAgeTypes: [] };
    }

    const result = ageTypesData.data as AvailableAgeTypesResult;

    // Transformer les données associées depuis la DB
    const dbSelectedAgeTypes: EntityAgeTypeWithAgeType[] = result.associated
      .filter((item) => !localRemovedIds.includes(item.ageTypeId))
      .map((item) => ({
        id: item.id,
        ageTypeId: item.ageTypeId,
        entityId:
          entityType === "hosting"
            ? (item as HostingAgeTypeWithAgeType).hostingId
            : (item as FlightAgeTypeWithAgeType).flightId,
        order: item.order,
        isActive: item.isActive,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        ageType: item.ageType,
      }));

    // Ajouter les nouveaux types d'âge sélectionnés localement
    const newSelectedAgeTypes: EntityAgeTypeWithAgeType[] = localSelectedIds
      .map((ageTypeId) => {
        const ageType = result.available.find((at) => at.id === ageTypeId);
        if (!ageType) return null;

        return {
          id: `temp-${ageTypeId}`,
          ageTypeId,
          entityId,
          order:
            dbSelectedAgeTypes.length + localSelectedIds.indexOf(ageTypeId),
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          ageType,
        };
      })
      .filter(Boolean) as EntityAgeTypeWithAgeType[];

    const allSelectedAgeTypes = [...dbSelectedAgeTypes, ...newSelectedAgeTypes];

    // Calculer les types d'âge disponibles
    const selectedAgeTypeIds = new Set(
      allSelectedAgeTypes.map((item) => item.ageTypeId)
    );
    const availableAgeTypes = result.available.filter(
      (ageType) => !selectedAgeTypeIds.has(ageType.id)
    );

    return {
      availableAgeTypes,
      selectedAgeTypes: allSelectedAgeTypes,
    };
  }, [ageTypesData, entityType, entityId, localSelectedIds, localRemovedIds]);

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

      setLocalSelectedIds((prev) => [...prev, ageType.id]);
      setLocalRemovedIds((prev) => prev.filter((id) => id !== ageType.id));
    },
    [checkOverlap]
  );

  const handleRemoveAgeType = useCallback(
    (ageTypeId: string) => {
      // Effacer toute erreur de chevauchement lorsqu'on supprime un type d'âge
      setOverlapError(null);

      // Si c'est un type ajouté localement, le retirer de localSelectedIds
      if (localSelectedIds.includes(ageTypeId)) {
        setLocalSelectedIds((prev) => prev.filter((id) => id !== ageTypeId));
      } else {
        // Si c'est un type de la DB, l'ajouter à localRemovedIds
        setLocalRemovedIds((prev) => [...prev, ageTypeId]);
      }
    },
    [localSelectedIds]
  );

  const handleSubmit = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const inputs: EntityAgeTypeInput[] = selectedAgeTypes.map((sat, idx) => ({
        ageTypeId: sat.ageTypeId,
        order: idx,
        isActive: sat.isActive,
      }));

      const result = await updateEntityAgeTypes(entityType, entityId, inputs);

      if (result.success) {
        // Reset local state
        setLocalSelectedIds([]);
        setLocalRemovedIds([]);
        await refreshAgeTypes();
        onSuccess();
      } else {
        logger({
          message: `Failed to update ${entityType} age types`,
          context: result.error,
        }).error();
      }
    } catch (error) {
      logger({
        message: `Failed to update ${entityType} age types`,
        context: error,
      }).error();
    } finally {
      setIsSubmitting(false);
    }
  }, [entityType, entityId, onSuccess, refreshAgeTypes, selectedAgeTypes]);

  return {
    entityData,
    error: entityError || ageTypesError,
    availableAgeTypes,
    selectedAgeTypes,
    isSubmitting,
    overlapError,
    handleAddAgeType,
    handleRemoveAgeType,
    handleSubmit,
  };
}

// === WRAPPER FUNCTIONS POUR COMPATIBILITÉ ===
