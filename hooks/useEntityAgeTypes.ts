"use client";
import useSWR from "swr";
import { getAgeTypesForEntity } from "@/actions/entity-age-types";
import {
  EntityType,
  HostingAgeTypeWithAgeType,
  FlightAgeTypeWithAgeType,
} from "@/types/hosting-age-types";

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

  // Extraire juste les types d'âge associés (les actifs)
  const ageTypes = data?.success
    ? data.data.associated.map(
        (item: HostingAgeTypeWithAgeType | FlightAgeTypeWithAgeType) =>
          item.ageType
      )
    : [];

  // Créer un map pour un accès rapide par ID
  const ageTypesMap = ageTypes.reduce((map, ageType) => {
    map[ageType.id] = ageType;
    return map;
  }, {} as Record<string, (typeof ageTypes)[0]>);

  return {
    ageTypes,
    ageTypesMap,
    isLoading,
    error,
    mutate,
  };
}
