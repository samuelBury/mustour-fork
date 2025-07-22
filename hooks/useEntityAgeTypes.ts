"use client";
import useSWR from "swr";
import { getAgeTypesForEntity } from "@/actions/entity-age-types";
import {
  EntityType,
  HostingAgeTypeWithAgeType,
  FlightAgeTypeWithAgeType,
} from "@/types/hosting-age-types";
import { AgeType } from "@/types";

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

  // Créer un map pour un accès rapide par ID
  const ageTypesMap = ageTypes.reduce((map, ageType) => {
    map[ageType.id] = ageType;
    return map;
  }, {} as Record<string, AgeType>);

  return {
    ageTypes,
    ageTypesMap,
    isLoading,
    error,
    mutate,
  };
}
