// UnifiedRoomPricingForm.tsx
import React, { useImperativeHandle } from "react";
import { useForm } from "react-hook-form";
import RoomPricingDisplay from "@/components/Hosting/pricing/RoomPricingDisplay";
import useRoomPricingManager from "@/hooks/hosting/useRoomPricing";
import {
  RoomPricingMode,
  AgeTypeFormData,
  RoomPricingFormData,
  RoomPricing,
  OrganizedAgeTypes,
} from "@/types/hostingPricing";

// Composant EmptyState simple
const EmptyState: React.FC = () => (
  <div className="text-center py-8 text-gray-500">
    Aucune chambre sélectionnée pour la tarification
  </div>
);

interface UnifiedRoomPricingFormProps {
  mode: RoomPricingMode;
  ageTypes: AgeTypeFormData[];
  initialData: RoomPricingFormData;
  onSubmit: (data: RoomPricingFormData) => void;
  getAgeTypeLabel: (
    ageType: AgeTypeFormData,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => string;
  getAgeTypePosition?: (
    ageTypeId: string,
    roomPricing: RoomPricing,
    currentIndex: number
  ) => number;
  organizeAgeTypes: (roomPricing: RoomPricing) => OrganizedAgeTypes;
  formRef: React.RefObject<{ submit: () => void }>;
}

const UnifiedRoomPricingForm: React.FC<UnifiedRoomPricingFormProps> = ({
  mode,
  ageTypes,
  initialData,
  onSubmit,
  getAgeTypeLabel,
  getAgeTypePosition,
  organizeAgeTypes,
  formRef,
}) => {
  // Initialiser le formulaire AVANT d'utiliser le hook manager
  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = useForm<RoomPricingFormData>({
    values: initialData, // Utiliser values au lieu de defaultValues
    mode: "onChange",
  });

  const watchedRoomsPricing = watch("roomsPricing");

  // Utiliser watchedRoomsPricing pour garantir le re-render
  const displayRoom = React.useMemo(() => {
    const rooms = watchedRoomsPricing || [];
    return rooms.find((rp) => rp.roomId === mode.roomIds[0]);
  }, [watchedRoomsPricing, mode.roomIds]);

  // Utiliser le hook manager avec les données du formulaire
  const { actions, getRoomPricing, getOrganizedAgeTypes } =
    useRoomPricingManager(mode, organizeAgeTypes, setValue, getValues);

  useImperativeHandle(formRef, () => ({
    submit: () => {
      handleSubmit(onSubmit)();
    },
  }));

  // Vérifier qu'on a bien des roomIds
  if (!mode.roomIds || mode.roomIds.length === 0) {
    return <EmptyState />;
  }

  if (!displayRoom) {
    return <EmptyState />;
  }

  // S'assurer que control n'est pas null
  if (!control) {
    console.error("Control is null in UnifiedRoomPricingForm");
    return <EmptyState />;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full">
      <RoomPricingDisplay
        roomPricing={displayRoom}
        ageTypes={ageTypes}
        organizedAgeTypes={getOrganizedAgeTypes(displayRoom.roomId)}
        actions={actions}
        isBulk={mode.type === "bulk"}
        getAgeTypeLabel={getAgeTypeLabel}
        getAgeTypePosition={getAgeTypePosition}
        control={control} // Passer le control ici
      />
    </form>
  );
};

export default UnifiedRoomPricingForm;
