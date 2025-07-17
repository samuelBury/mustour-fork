import useSWR from "swr";
import axios from "axios";
import { useState } from "react";
import { Building as BuildingType } from "@/types/building";

const fetcher = (url: string) => axios.get(url).then((res) => res.data);

interface UseBuildingsOptions {
  onError?: (error: any) => void;
  revalidateOnFocus?: boolean;
}

export default function useBuildings(
  hostingId: string | undefined,
  options: UseBuildingsOptions = {}
) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const buildingsUrl = hostingId
    ? `/api/hostings/buildings?hostingId=${hostingId}`
    : null;

  const {
    data: buildings = [],
    isLoading,
    isValidating,
    mutate: revalidate,
  } = useSWR(buildingsUrl, fetcher, {
    revalidateOnFocus: options.revalidateOnFocus ?? false,
    onError: (err) => {
      console.error("Erreur lors de la récupération des bâtiments:", err);
      setError("Erreur lors de la récupération des bâtiments");
      if (options.onError) {
        options.onError(err);
      }
    },
  });

  const saveBuilding = async (buildingData: BuildingType) => {
    if (!hostingId) {
      setError("ID d'hébergement manquant");
      return null;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const dataToSend = {
        ...buildingData,
        hostingId: buildingData.hostingId || hostingId,
      };

      const response = await fetch("/api/hostings/buildings", {
        method: "POST",
        body: JSON.stringify(dataToSend),
      });

      revalidate();

      setSuccess(
        dataToSend.dbId
          ? `Bâtiment "${dataToSend.name}" mis à jour avec succès`
          : `Bâtiment "${dataToSend.name}" créé avec succès`
      );

      setTimeout(() => setSuccess(null), 3000);

      return response.json();
    } catch (err: any) {
      console.error("Erreur lors de la sauvegarde du bâtiment:", err);
      setError(
        err.response?.data?.error ||
          err.message ||
          "Une erreur est survenue lors de la sauvegarde du bâtiment"
      );

      setTimeout(() => setError(null), 3000);

      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Supprime un bâtiment
   */
  const deleteBuilding = async (buildingId: string) => {
    if (!buildingId) {
      setError("ID de bâtiment manquant");
      return false;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await axios.delete(`/api/hostings/buildings?id=${buildingId}`);

      revalidate();

      setSuccess("Bâtiment supprimé avec succès");

      setTimeout(() => setSuccess(null), 3000);

      return true;
    } catch (err: any) {
      console.error("Erreur lors de la suppression du bâtiment:", err);
      setError(
        err.response?.data?.error ||
          err.message ||
          "Une erreur est survenue lors de la suppression du bâtiment"
      );

      setTimeout(() => setError(null), 3000);

      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Sauvegarde un lot de bâtiments (création et mise à jour)
   */
  const saveBuildingsBatch = async (buildingsData: BuildingType[]) => {
    if (!hostingId) {
      setError("ID d'hébergement manquant");
      return false;
    }

    if (buildingsData.length === 0) {
      setError("Aucun bâtiment à sauvegarder");
      return false;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const promises = buildingsData.map(async (buildingData) => {
        const dataToSend = {
          ...buildingData,
          hostingId: buildingData.hostingId || hostingId,
        };

        const response = await axios.post(
          "/api/hostings/buildings",
          dataToSend
        );
        return response.data;
      });

      const results = await Promise.allSettled(promises);

      const failures = results.filter((r) => r.status === "rejected");
      if (failures.length > 0) {
        const firstError = (failures[0] as PromiseRejectedResult).reason;
        throw firstError;
      }

      revalidate();

      setSuccess("Tous les bâtiments ont été enregistrés avec succès");

      setTimeout(() => setSuccess(null), 3000);

      return true;
    } catch (err: any) {
      console.error("Erreur lors de la sauvegarde des bâtiments:", err);
      setError(
        err.response?.data?.error ||
          err.message ||
          "Une erreur est survenue lors de la sauvegarde des bâtiments"
      );

      setTimeout(() => setError(null), 3000);

      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    buildings,
    isLoading,
    isValidating,
    isSubmitting,
    error,
    success,
    saveBuilding,
    deleteBuilding,
    saveBuildingsBatch,
    revalidate,
  };
}
