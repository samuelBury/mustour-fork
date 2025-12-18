"use client";

import { useMemo, useCallback } from "react";
import Checkbox from "@/components/Form/Checkbox";
import { FlightSeatPrice } from "@/types/reservation/flightSearch";

interface AgeTypeInfo {
  ageTypeId: string;
  ageTypeLabel: string;
  minAge: number;
  maxAge: number;
}

interface AgeTypeFilterProps {
  prices: FlightSeatPrice[];
  selectedAgeTypeIds: string[];
  onFilterChange: (ageTypeIds: string[]) => void;
}

export const AgeTypeFilter = ({
  prices,
  selectedAgeTypeIds,
  onFilterChange,
}: AgeTypeFilterProps) => {
  const uniqueAgeTypes = useMemo((): AgeTypeInfo[] => {
    const typesMap = new Map<string, AgeTypeInfo>();
    prices.forEach((price) => {
      if (!typesMap.has(price.ageTypeId)) {
        typesMap.set(price.ageTypeId, {
          ageTypeId: price.ageTypeId,
          ageTypeLabel: price.ageTypeLabel,
          minAge: price.minAge,
          maxAge: price.maxAge,
        });
      }
    });
    return Array.from(typesMap.values());
  }, [prices]);

  const handleToggle = useCallback(
    (ageTypeId: string) => {
      const isSelected = selectedAgeTypeIds.includes(ageTypeId);
      if (isSelected) {
        const newSelection = selectedAgeTypeIds.filter((id) => id !== ageTypeId);
        if (newSelection.length > 0) {
          onFilterChange(newSelection);
        }
      } else {
        onFilterChange([...selectedAgeTypeIds, ageTypeId]);
      }
    },
    [selectedAgeTypeIds, onFilterChange]
  );

  if (uniqueAgeTypes.length <= 1) {
    return null;
  }

  return (
    <div className="flex items-center gap-4 mb-3">
      <span className="text-sm text-gray-600">Filtrer par type:</span>
      <div className="flex gap-4 flex-wrap">
        {uniqueAgeTypes.map((ageType) => (
          <Checkbox
            key={ageType.ageTypeId}
            checked={selectedAgeTypeIds.includes(ageType.ageTypeId)}
            onChange={() => handleToggle(ageType.ageTypeId)}
            label={`${ageType.ageTypeLabel} (${ageType.minAge}-${ageType.maxAge})`}
            className={{
              container: "text-sm",
            }}
          />
        ))}
      </div>
    </div>
  );
};
