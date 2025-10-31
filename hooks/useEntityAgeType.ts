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
import { toast } from "@/components/ui/use-toast";
import {
  checkOverlapWithExisting,
  AgeTypeForOverlap,
} from "@/utils/age-overlap";

// Types génériques

interface UseEntityAgeTypesParams {
  entityType: EntityType;
  entityId: string;
  onSuccess: () => void;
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
  const [localMaxAgeDeltaOverrides, setLocalMaxAgeDeltaOverrides] = useState<
    Record<string, number | null | undefined>
  >({});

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
        maxAgeDeltaInMonths:
          localMaxAgeDeltaOverrides[item.ageTypeId] !== undefined
            ? localMaxAgeDeltaOverrides[item.ageTypeId]
            : item.maxAgeDeltaInMonths,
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
          maxAgeDeltaInMonths:
            localMaxAgeDeltaOverrides[ageTypeId] !== undefined
              ? localMaxAgeDeltaOverrides[ageTypeId]
              : undefined,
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
  }, [
    ageTypesData,
    entityType,
    entityId,
    localSelectedIds,
    localRemovedIds,
    localMaxAgeDeltaOverrides,
  ]);

  // Vérifier le chevauchement entre un type d'âge et la liste des types sélectionnés
  const checkOverlap = useCallback(
    (
      newAgeType: AgeTypeBasic
    ): { hasOverlap: boolean; message: string | null } => {
      // Convertir le nouveau type d'âge au format AgeTypeForOverlap
      const newAgeTypeForOverlap: AgeTypeForOverlap = {
        id: newAgeType.id,
        label: newAgeType.label,
        minAge: newAgeType.minAge,
        maxAge: newAgeType.maxAge,
        ageUnit: newAgeType.ageUnit,
        outsideParentRoom: newAgeType.outsideParentRoom,
      };

      // Convertir les types d'âge sélectionnés au format AgeTypeForOverlap
      const existingAgeTypes: AgeTypeForOverlap[] = selectedAgeTypes.map(
        (selected) => ({
          id: selected.ageType.id,
          label: selected.ageType.label,
          minAge: selected.ageType.minAge,
          maxAge: selected.ageType.maxAge,
          ageUnit: selected.ageType.ageUnit,
          outsideParentRoom: selected.ageType.outsideParentRoom,
        })
      );

      // Utiliser la fonction utilitaire pour vérifier le chevauchement
      return checkOverlapWithExisting(newAgeTypeForOverlap, existingAgeTypes);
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
        maxAgeDeltaInMonths: sat.maxAgeDeltaInMonths,
      }));

      const result = await updateEntityAgeTypes(entityType, entityId, inputs);

      if (result.success) {
        // Reset local state
        setLocalSelectedIds([]);
        setLocalRemovedIds([]);
        setLocalMaxAgeDeltaOverrides({});
        await refreshAgeTypes();
        onSuccess();
      } else {
        logger({
          message: `Failed to update ${entityType} age types`,
          context: result.error,
        }).error();

        // Afficher l'erreur dans un toast
        toast({
          title: "Erreur",
          description:
            result.error || `Erreur lors de la mise à jour des types d'âge`,
          variant: "destructive",
        });
      }
    } catch (error) {
      logger({
        message: `Failed to update ${entityType} age types`,
        context: error,
      }).error();

      // Afficher l'erreur dans un toast
      toast({
        title: "Erreur",
        description:
          error instanceof Error
            ? error.message
            : `Erreur lors de la mise à jour des types d'âge`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [entityType, entityId, onSuccess, refreshAgeTypes, selectedAgeTypes]);

  const handleUpdateMaxAgeDelta = useCallback(
    (ageTypeId: string, value: number | null | undefined) => {
      setLocalMaxAgeDeltaOverrides((prev) => ({
        ...prev,
        [ageTypeId]: value,
      }));
    },
    []
  );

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
    handleUpdateMaxAgeDelta,
  };
}

// === WRAPPER FUNCTIONS POUR COMPATIBILITÉ ===
