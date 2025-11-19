import { useState, useMemo, useCallback } from "react";
import { useForm } from "react-hook-form";
import useSWR from "swr";
import { toast } from "@/components/ui/use-toast";
import { OrganigrammeItem } from "@/types/trip";
import { DocumentData } from "@/types";
import {
  getProductDocuments,
  updateProductDocuments,
} from "@/actions/documents.actions";
import { getItemType } from "@/hooks/organigram/useSelectedItems";
import { DocumentModalState, EntityInfo } from "./types";

export const useDocumentsManagement = (items: OrganigrammeItem[]) => {
  const [documentsModal, setDocumentsModal] = useState<DocumentModalState>({
    isOpen: false,
    item: null,
    documents: [],
    loading: false,
  });
  const [documentsCounts, setDocumentsCounts] = useState<
    Record<string, number>
  >({});
  const { setValue, watch } = useForm<{ documents: DocumentData[] }>({
    defaultValues: { documents: [] },
  });

  const getEntityInfo = useCallback(
    (item: OrganigrammeItem): EntityInfo | null => {
      if (item.flightId) {
        // Pour les transferts, on utilise aussi flightId mais avec transportMode AUTOCAR
        if (item.section === "transfert") {
          return { type: "autocar", id: item.transfertId };
        }
        return { type: "flight", id: item.flightId };
      }
      if (item.hostingId && item.pricingPeriodId) {
        return { type: "pricingPeriod", id: item.pricingPeriodId };
      }
      return null;
    },
    []
  );

  const documentsCountsFetcher = useCallback(async () => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      const entityInfo = getEntityInfo(item);
      if (entityInfo) {
        const result = await getProductDocuments(
          entityInfo.type,
          entityInfo.id
        );
        if (result.success) {
          counts[`${item.section}-${item.id}`] = result.documents?.length || 0;
        }
      }
    }
    return counts;
  }, [items, getEntityInfo]);

  const { mutate: mutateDocumentsCounts } = useSWR(
    items.length > 0
      ? ["documents-counts", items.map((i) => `${i.section}-${i.id}`).join(",")]
      : null,
    documentsCountsFetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      onSuccess: (data) => {
        if (data) setDocumentsCounts(data);
      },
    }
  );

  const openDocumentsModal = useCallback(
    async (item: OrganigrammeItem) => {
      const entityInfo = getEntityInfo(item);
      if (!entityInfo) {
        toast({
          title: "Non disponible",
          description:
            "Les documents ne sont pas disponibles pour ce type de produit",
          variant: "destructive",
        });
        return;
      }

      setDocumentsModal({ isOpen: true, item, documents: [], loading: true });
      const result = await getProductDocuments(entityInfo.type, entityInfo.id);

      if (result.success) {
        const docs = result.documents || [];
        setValue("documents", docs);
        setDocumentsModal((prev) => ({
          ...prev,
          documents: docs,
          loading: false,
        }));
        setDocumentsCounts((prev) => ({
          ...prev,
          [`${item.section}-${item.id}`]: docs.length,
        }));
        mutateDocumentsCounts();
      } else {
        toast({
          title: "Erreur",
          description: result.error || "Impossible de charger les documents",
          variant: "destructive",
        });
        setDocumentsModal((prev) => ({ ...prev, loading: false }));
      }
    },
    [getEntityInfo, setValue, mutateDocumentsCounts]
  );

  const handleSaveDocuments = useCallback(
    async (documents: DocumentData[]) => {
      if (!documentsModal.item) return;
      const entityInfo = getEntityInfo(documentsModal.item);
      if (!entityInfo) return;

      setDocumentsModal((prev) => ({ ...prev, loading: true }));
      const result = await updateProductDocuments(
        entityInfo.type,
        entityInfo.id,
        documents
      );

      if (result.success) {
        toast({
          title: "Documents mis à jour",
          description: "Les documents ont été enregistrés avec succès",
        });
        setDocumentsModal({
          isOpen: false,
          item: null,
          documents: [],
          loading: false,
        });
        mutateDocumentsCounts();
      } else {
        toast({
          title: "Erreur",
          description:
            result.error || "Impossible de sauvegarder les documents",
          variant: "destructive",
        });
        setDocumentsModal((prev) => ({ ...prev, loading: false }));
      }
    },
    [documentsModal.item, getEntityInfo, mutateDocumentsCounts]
  );

  const handleDeleteDocument = useCallback(
    (id: string) => {
      const currentDocs = watch("documents") || [];
      setValue(
        "documents",
        currentDocs.filter((doc) => doc.id !== id)
      );
    },
    [watch, setValue]
  );

  return {
    documentsModal,
    documentsCounts,
    setDocumentsModal,
    openDocumentsModal,
    handleSaveDocuments,
    handleDeleteDocument,
    getEntityInfo,
    setValue,
    watch,
  };
};

export const useItemOrdering = (
  items: OrganigrammeItem[],
  onReorderItems: (newItems: OrganigrammeItem[]) => void
) => {
  const orderedItems = useMemo(
    () => [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [items]
  );

  const grouped = useMemo(() => {
    return orderedItems.reduce<Record<string, OrganigrammeItem[]>>(
      (acc, item) => {
        const type = getItemType(item);

        // Pour les transferts, regrouper par date + direction uniquement
        if (item.section === "transfert") {
          // Normaliser la date pour le regroupement
          let departureDate = "no-date";
          if (item.departureDate) {
            try {
              // Si c'est déjà une string ISO, extraire juste la date
              const dateStr = item.departureDate as string;
              // Prendre seulement YYYY-MM-DD peu importe le format
              departureDate = dateStr.substring(0, 10);
            } catch (e) {
              departureDate = "no-date";
            }
          }

          // Déterminer la direction
          const direction = item.direction?.aller
            ? "aller"
            : item.direction?.retour
            ? "retour"
            : "no-direction";

          // Créer une clé simple basée uniquement sur la date et la direction
          const groupKey = `transfert-${direction}-${departureDate}`;

          if (!acc[groupKey]) acc[groupKey] = [];
          acc[groupKey].push(item);
        } else {
          // Pour les autres types, garder le regroupement par type seulement
          if (!acc[type]) acc[type] = [];
          acc[type].push(item);
        }
        return acc;
      },
      {}
    );
  }, [orderedItems]);

  const handleMove = useCallback(
    (index: number, direction: "up" | "down") => {
      const swapIndex = direction === "up" ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= orderedItems.length) return;

      const newList = [...orderedItems];
      [newList[index], newList[swapIndex]] = [
        newList[swapIndex],
        newList[index],
      ];
      onReorderItems(newList.map((item, i) => ({ ...item, order: i })));
    },
    [orderedItems, onReorderItems]
  );

  return { orderedItems, grouped, handleMove };
};
