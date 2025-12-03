"use client";

import { useState, useCallback } from "react";
import { toast } from "@/components/ui/use-toast";
import {
  updateFlightNotesAction,
  updateTransferNotesAction,
} from "@/actions/quoteActions";

type ProductType = "flight" | "transfer";

interface UseProductNotesOptions {
  productId: string;
  productType: ProductType;
  initialNotes?: string | null;
  onSuccess?: () => void;
}

/**
 * Hook pour gerer les notes d'un produit (vol ou transfert)
 */
export const useProductNotes = ({
  productId,
  productType,
  initialNotes = "",
  onSuccess,
}: UseProductNotesOptions) => {
  const [isUpdating, setIsUpdating] = useState(false);

  const updateNotes = useCallback(
    async (notes: string) => {
      setIsUpdating(true);

      try {
        let result;
        if (productType === "flight") {
          result = await updateFlightNotesAction(productId, notes);
        } else {
          result = await updateTransferNotesAction(productId, notes);
        }

        if (!result.success) {
          toast({
            title: "Erreur",
            description: result.error,
            variant: "destructive",
          });
          return false;
        }

        toast({
          title: "Notes enregistrees",
          description: "Les notes ont ete mises a jour avec succes",
        });

        onSuccess?.();
        return true;
      } catch {
        toast({
          title: "Erreur",
          description: "Une erreur inattendue est survenue",
          variant: "destructive",
        });
        return false;
      } finally {
        setIsUpdating(false);
      }
    },
    [productId, productType, onSuccess]
  );

  return {
    notes: initialNotes || "",
    updateNotes,
    isUpdating,
  };
};

export default useProductNotes;
