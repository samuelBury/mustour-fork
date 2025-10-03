import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { UseFormReturn } from "react-hook-form";

export function usePrefillFromTemporary(formMethods: UseFormReturn<any>) {
  const searchParams = useSearchParams();
  const isTemporary = searchParams.get("isTemporary") === "true";
  const tempProductId = searchParams.get("tempProductId");
  const tripId = searchParams.get("tripId");

  useEffect(() => {
    if (isTemporary && tempProductId) {
      // List of parameters to exclude from form prefill
      const excludeParams = ["isTemporary", "tempProductId", "tripId"];

      // Iterate through all search params and prefill form
      searchParams.forEach((value, key) => {
        if (!excludeParams.includes(key)) {
          // Check if the field exists in the form
          const currentValue = formMethods.getValues(key);

          // Only set value if field exists (currentValue is not undefined)
          if (currentValue !== undefined || key.includes(".")) {
            // Handle nested fields (e.g., "address.city")
            if (key.includes(".")) {
              const parts = key.split(".");
              let obj = {};
              let current = obj;

              for (let i = 0; i < parts.length - 1; i++) {
                current[parts[i]] = {};
                current = current[parts[i]];
              }
              current[parts[parts.length - 1]] = value;

              formMethods.setValue(parts[0], {
                ...formMethods.getValues(parts[0]),
                ...obj[parts[0]]
              });
            } else {
              // Handle date fields
              if (key.includes("Date") || key.includes("date")) {
                // Ensure date format is correct
                const dateValue = value.includes("T") ? value.split("T")[0] : value;
                formMethods.setValue(key, dateValue);
              } else {
                formMethods.setValue(key, value);
              }
            }
          }
        }
      });
    }
  }, [searchParams, isTemporary, tempProductId, formMethods]);

  return {
    isTemporary,
    tempProductId,
    tripId,
  };
}