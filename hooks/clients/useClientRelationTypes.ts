import { useState, useEffect } from "react";
import useSWR from "swr";

interface RelationTypeOption {
  value: string;
  label: string;
}

const DEFAULT_RELATION_TYPES: RelationTypeOption[] = [
  { value: "", label: "Type de relation" },
  { value: "famille", label: "Famille" },
  { value: "ami", label: "Ami" },
  { value: "collegue", label: "Collègue" },
  { value: "autre", label: "Autre" },
];

export const useClientRelationTypes = () => {
  const [relationTypes, setRelationTypes] = useState<RelationTypeOption[]>(
    DEFAULT_RELATION_TYPES
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { data: types, error: swrError } = useSWR(
    "/api/client-relation-types",
    async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Erreur lors du chargement des types de relation");
      }
      return response.json();
    },
    {
      revalidateOnFocus: true,
    }
  );

  useEffect(() => {
    if (types) {
      const mergedTypes = [...DEFAULT_RELATION_TYPES];

      types.forEach((apiType: RelationTypeOption) => {
        if (
          apiType.value &&
          !mergedTypes.some((t) => t.value === apiType.value)
        ) {
          mergedTypes.push(apiType);
        }
      });

      setRelationTypes(mergedTypes);
      setIsLoading(false);
    }

    if (swrError) {
      console.error("Error fetching relation types:", swrError);
      setError(
        swrError instanceof Error ? swrError.message : "Erreur inconnue"
      );
      setRelationTypes(DEFAULT_RELATION_TYPES);
      setIsLoading(false);
    }
  }, [types, swrError]);

  return { relationTypes, isLoading, error };
};
