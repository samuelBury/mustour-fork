import BlockTitle from "@/components/BlockTitle";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RoomTypeFormData, roomTypeSchema } from "@/types/hosting";
import { toast } from "@/components/ui/use-toast";
import Button from "@/components/Button";
import {
  createFormData,
  saveRoomType,
  roomTypeOptions,
} from "./RoomDetailsService";
import {
  RoomDetailsHeader,
  RoomDetailsForm,
  RoomPhotosSection,
  RoomDescriptionSection,
  BedsSection,
  EquipmentSection,
} from "./RoomDetailsComponents";
import { blockTitleBaseClassNames, SettingsLink } from "./RoomDetailsUtils";
import { isEmpty } from "@/utils/checker";

const RoomDetails = ({
  photo,
  defaultValues,
  hostingId,
  setIsSubmitting,
}: {
  photo?: File | string | null;
  defaultValues?: RoomTypeFormData;
  hostingId?: string;
  setIsSubmitting: (isSubmitting: boolean) => void;
}) => {
  // State
  const [roomPhoto, setRoomPhoto] = useState<File | string | null>(
    photo || defaultValues?.photo || null
  );
  const [roomPlanPhoto, setRoomPlanPhoto] = useState<File | string | null>(
    defaultValues?.roomPlanPhoto || null
  );

  // Déterminer si c'est une mise à jour ou une création
  const isUpdate = !!defaultValues?.id;

  // Form
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RoomTypeFormData>({
    resolver: zodResolver(roomTypeSchema),
    defaultValues: {
      ...defaultValues,
      photos: defaultValues?.photos || [],
      regularBeds: isEmpty(defaultValues?.regularBeds)
        ? [{ bedType: "" }]
        : defaultValues?.regularBeds,
      extraBeds: isEmpty(defaultValues?.extraBeds)
        ? [{ bedType: "" }]
        : defaultValues?.extraBeds,
      equipmentOptions:
        defaultValues?.equipmentOptions ||
        roomTypeOptions.equipmentOptions.reduce(
          (acc, option) => ({
            ...acc,
            [option.value]: false,
          }),
          {}
        ),
      options: defaultValues?.options || [{ label: "" }],
      supplyEquipment: defaultValues?.supplyEquipment || [{ label: "" }],
      id: defaultValues?.id || undefined,
      hostingId: defaultValues?.hostingId || hostingId,
    },
  });

  // Submit
  const onSubmit = async (data: RoomTypeFormData) => {
    try {
      const parsedData = roomTypeSchema.parse(data);
      const formData = createFormData(
        parsedData,
        roomPhoto,
        roomPlanPhoto,
        defaultValues
      );

      // Vérifier que l'ID de l'hébergement est disponible
      const roomHostingId = parsedData.hostingId || hostingId;
      if (!roomHostingId) {
        throw new Error("L'ID de l'hébergement est requis");
      }

      const response = await saveRoomType(
        formData,
        roomHostingId,
        parsedData.id // Utiliser l'ID du type de chambre pour la mise à jour
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Erreur lors de l'enregistrement: ${response.status}`
        );
      }

      toast({
        title: isUpdate
          ? "Chambre mise à jour avec succès"
          : "Chambre enregistrée avec succès",
        status: "success",
      });
      setIsSubmitting(false);
    } catch (error) {
      console.error("Erreur:", error);
      toast({
        title: "Une erreur est survenue lors de l'enregistrement.",
        status: "error",
      });
    }
  };

  return (
    <div className="flex flex-col gap-10 my-10">
      {/* Détails de la chambre */}
      <BlockTitle
        color="#C7B198"
        classNames={blockTitleBaseClassNames}
        outside
        rightElement={<RoomDetailsHeader register={register} />}
        title="Details de la chambre"
      >
        <RoomDetailsForm
          register={register}
          errors={errors}
          control={control}
          roomPhoto={roomPhoto}
          setRoomPhoto={setRoomPhoto}
        />
      </BlockTitle>

      {/* Photos */}
      <BlockTitle
        color="#C7B198"
        title="Photo"
        classNames={{
          ...blockTitleBaseClassNames,
          content:
            "bg-lightBrown flex-row items-center gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <RoomPhotosSection
          register={register}
          errors={errors}
          control={control}
        />
      </BlockTitle>

      {/* Description */}
      <BlockTitle
        color="#C7B198"
        title="Description"
        classNames={{
          ...blockTitleBaseClassNames,
          content:
            "bg-lightBrown flex-row items-center gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <RoomDescriptionSection register={register} errors={errors} />
      </BlockTitle>

      {/* Lits */}
      <BlockTitle
        color="#C7B198"
        title="Lits"
        classNames={{
          ...blockTitleBaseClassNames,
          content:
            "bg-lightBrown relative flex-row justify-between items-end gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <SettingsLink
          className="absolute top-2 left-2"
          title="Ajouter un type de lit"
        />
        <BedsSection register={register} errors={errors} control={control} />
      </BlockTitle>

      {/* Equipements et Options */}
      <BlockTitle
        color="#C7B198"
        title="Equipements et Options"
        classNames={{
          ...blockTitleBaseClassNames,
          content:
            "bg-lightBrown flex-row justify-between items-center gap-4 border border-lightGray2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <EquipmentSection
          register={register}
          errors={errors}
          control={control}
          roomPlanPhoto={roomPlanPhoto}
          setRoomPlanPhoto={setRoomPlanPhoto}
        />
      </BlockTitle>

      {/* Buttons */}
      <div className="flex justify-end gap-4">
        <Button variant="transparent" className="bg-red-400" type="button">
          Annuler
        </Button>
        <Button
          variant="secondary"
          type="button"
          className="disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isSubmitting}
          onClick={handleSubmit(onSubmit, (errors) => {
            console.log("errors", errors);
          })}
        >
          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
    </div>
  );
};

export default RoomDetails;
