// React/Next.js imports
import { useState } from "react";
import { useForm } from "react-hook-form";

// Third-party libraries
import { zodResolver } from "@hookform/resolvers/zod";

// Internal imports
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";

// Types
import { RoomTypeFormData, roomTypeSchema } from "@/types/hosting";

// Local imports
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
  EquipmentSection,
} from "./RoomDetailsComponents";
import { RoomSectionManager } from "./RoomSectionManager";
import { blockTitleBaseClassNames } from "./RoomDetailsUtils";
import { isEmpty } from "@/utils/checker";

interface RoomDetailsProps {
  photo?: File | string | null;
  defaultValues?: RoomTypeFormData;
  hostingId?: string;
  setIsSubmited: (isSubmited: boolean) => void;
  handleBackToList: (confirmLeaveAlert?: boolean) => void;
}

const RoomDetails = ({
  photo,
  defaultValues,
  hostingId,
  setIsSubmited,
  handleBackToList,
}: RoomDetailsProps) => {
  const [roomPhoto, setRoomPhoto] = useState<File | string | null>(
    photo || defaultValues?.photo || null
  );

  const [activateSections, setActivateSections] = useState(
    !!(defaultValues?.sections && defaultValues.sections.length > 0)
  );
  const [shouldInitialize, setShouldInitialize] = useState(false);
  const [roomPlanPhoto, setRoomPlanPhoto] = useState<File | string | null>(
    defaultValues?.roomPlanPhoto || null
  );

  const isUpdate = !!defaultValues?.id;

  // Form
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<RoomTypeFormData>({
    resolver: zodResolver(roomTypeSchema),
    defaultValues: {
      ...defaultValues,
      photos: defaultValues?.photos || [],
      regularBeds: [],
      extraBeds: [],
      equipmentOptions:
        defaultValues?.equipmentOptions ||
        roomTypeOptions.equipmentOptions.reduce(
          (acc, option) => ({
            ...acc,
            [option.value]: false,
          }),
          {}
        ),
      options: isEmpty(defaultValues?.options)
        ? [{ label: "" }]
        : defaultValues?.options,
      supplyEquipment: isEmpty(defaultValues?.supplyEquipment)
        ? [{ label: "" }]
        : defaultValues?.supplyEquipment,
      sections:
        defaultValues?.sections?.map((section) => ({
          ...section,
          dbId: section.id || section.dbId, // Conserver l'ID de la base de données
          regularBeds: section.regularBeds?.filter((bed) => bed.bedType) || [],
          extraBeds: section.extraBeds?.filter((bed) => bed.bedType) || [],
        })) || [],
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
        parsedData.id
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Erreur lors de l'enregistrement: ${response.status}`
        );
      }

      try {
        await response.json();
      } catch (error) {
        throw new Error("Erreur lors de la lecture de la réponse du serveur");
      }

      handleBackToList(false);
      toast({
        title: isUpdate
          ? "Chambre mise à jour avec succès"
          : "Chambre enregistrée avec succès",
      });
      setIsSubmited(true);
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Une erreur est survenue lors de l'enregistrement.";
      toast({
        title: errorMessage,
      });
    }
  };

  const values = watch();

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

      {!activateSections && (
        <div className="flex justify-center">
          <Button
            variant="primary"
            onClick={() => {
              setActivateSections(true);
              setShouldInitialize(true);
            }}
          >
            {`Détails de la ${values.type || "chambre"}`}
          </Button>
        </div>
      )}

      {/* Lits ou Sections */}
      {activateSections && (
        <BlockTitle
          color="#C7B198"
          title={`${values.type} ${values.name}`}
          classNames={{
            ...blockTitleBaseClassNames,
            content:
              "bg-lightBrown relative flex-col gap-4 border border-lightBrown2 rounded-b-lg bg-cover bg-center overflow-hidden",
          }}
        >
          <RoomSectionManager
            register={register}
            errors={errors}
            control={control}
            shouldInitializeEmpty={shouldInitialize}
            onVisibleChange={(hasVisible) => {
              if (!hasVisible) {
                setActivateSections(false);
                setShouldInitialize(false);
              } else {
                setActivateSections(true);
              }
            }}
          />
        </BlockTitle>
      )}

      {/* Photos */}
      <BlockTitle
        color="#C7B198"
        title="Photo"
        classNames={{
          ...blockTitleBaseClassNames,
          content:
            "bg-lightBrown flex-row items-center gap-4 border border-lightBrown2 rounded-b-lg bg-cover bg-center overflow-hidden",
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
            "bg-lightBrown flex-row items-center gap-4 border border-lightBrown2 rounded-b-lg bg-cover bg-center overflow-hidden",
        }}
      >
        <RoomDescriptionSection register={register} errors={errors} />
      </BlockTitle>

      <BlockTitle
        color="#C7B198"
        title="Equipements et Options"
        classNames={{
          ...blockTitleBaseClassNames,
          content:
            "bg-lightBrown flex-row justify-between items-center gap-4 border border-lightBrown2 rounded-b-lg bg-cover bg-center overflow-hidden",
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
        <Button
          onClick={() => handleBackToList(true)}
          variant="transparent"
          className="bg-red-400"
          type="button"
        >
          Annuler
        </Button>
        <Button
          variant="secondary"
          type="button"
          className="disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isSubmitting}
          onClick={handleSubmit(onSubmit, (errors) => {
            console.log("errors submit", errors);
          })}
        >
          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
    </div>
  );
};

export default RoomDetails;
