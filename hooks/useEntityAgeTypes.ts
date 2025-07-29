"use client";
import useSWR from "swr";
import { getAgeTypesForEntity } from "@/actions/entity-age-types";
import {
  EntityType,
  HostingAgeTypeWithAgeType,
  FlightAgeTypeWithAgeType,
} from "@/types/hosting-age-types";
import { AgeType } from "@/types";
import { enrichAgeType, EnrichedAgeType } from "@/utils/ageTypeLabels";

interface UseEntityAgeTypesProps {
  entityType: EntityType;
  entityId?: string;
}

export function useEntityAgeTypes({
  entityType,
  entityId,
}: UseEntityAgeTypesProps) {
  const { data, error, isLoading, mutate } = useSWR(
    entityId ? [`${entityType}-age-types`, entityId] : null,
    () => getAgeTypesForEntity(entityType, entityId!)
  );

  // Extraire juste les types d'âge associés (les actifs) et les caster en AgeType
  const ageTypes: AgeType[] = data?.success
    ? data.data.associated.map(
        (item: HostingAgeTypeWithAgeType | FlightAgeTypeWithAgeType) =>
          item.ageType as unknown as AgeType
      )
    : [];

  // Enrichir les ageTypes avec un displayLabel
  const ageTypesWithDisplay = ageTypes.map(enrichAgeType);

  // Créer un map pour un accès rapide par ID
  const ageTypesMap = ageTypesWithDisplay.reduce((map, ageType) => {
    map[ageType.id] = ageType;
    return map;
  }, {} as Record<string, EnrichedAgeType>);

  return {
    ageTypes: ageTypesWithDisplay,
    ageTypesMap,
    isLoading,
    error,
    mutate,
  };
}
