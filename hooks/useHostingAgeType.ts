import { useState, useEffect, useCallback } from "react";
import useSWR from "swr";
import {
  getAgeTypesForHosting,
  getHostingDetails,
  updateHostingAgeTypes,
} from "@/actions/hosting-age-types/hosting-age-types";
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

  const handleAddAgeType = useCallback(
    (ageType: AgeTypeBasic) => {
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
    [hostingId, selectedAgeTypes.length]
  );

  const handleRemoveAgeType = useCallback(
    (ageTypeId: string) => {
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
    handleAddAgeType,
    handleRemoveAgeType,
    handleSubmit,
  };
}
