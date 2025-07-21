import { useWatch, Control, Path } from "react-hook-form";
import { FlightFormData, FlightAgencySeatFormData } from "@/types/flight";

interface UseWatchedItemProps {
  control: Control<FlightFormData>;
  fieldPrefix: string;
  index: number;
  item: FlightAgencySeatFormData;
}

export const useWatchedItem = ({
  control,
  fieldPrefix,
  index,
  item,
}: UseWatchedItemProps): FlightAgencySeatFormData => {
  // Surveiller les champs qui affectent le calcul du prix
  const seatClass = useWatch({
    control,
    name: `${fieldPrefix}.${index}.seatClass` as Path<FlightFormData>,
  });

  const category = useWatch({
    control,
    name: `${fieldPrefix}.${index}.category` as Path<FlightFormData>,
  });

  const ageTypeId = useWatch({
    control,
    name: `${fieldPrefix}.${index}.ageTypeId` as Path<FlightFormData>,
  });

  const isAllAges = useWatch({
    control,
    name: `${fieldPrefix}.${index}.isAllAges` as Path<FlightFormData>,
  });

  // Retourner l'item avec les valeurs surveillées
  return {
    ...item,
    seatClass: (seatClass as FlightAgencySeatFormData['seatClass']) ?? item.seatClass,
    category: (category as FlightAgencySeatFormData['category']) ?? item.category,
    ageTypeId: (ageTypeId as string | undefined) ?? item.ageTypeId,
    isAllAges: (isAllAges as boolean | undefined) ?? item.isAllAges,
  };
};