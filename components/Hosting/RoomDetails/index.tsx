// React/Next.js imports
import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";

// Third-party libraries
import { zodResolver } from "@hookform/resolvers/zod";

// Internal imports
import BlockTitle from "@/components/BlockTitle";
import Button from "@/components/Button";
import RoomTypeCard from "@/components/Hosting/RoomTypeCard";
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
  BedsSection,
  EquipmentSection,
} from "./RoomDetailsComponents";
import { RoomSectionManager } from "./RoomSectionManager";
import { blockTitleBaseClassNames, SettingsLink } from "./RoomDetailsUtils";
import { isEmpty } from "@/utils/checker";

// Type definitions for the component
interface RoomTypeApiResponse {
  id: string;
  name?: string;
  type?: string;
  photo?: string;
  totalCount?: number;
  numberOfRoomsAllocated?: number;
  equipmentOptions?: Record<string, boolean>;
  regularBeds?: Array<{
    bedType: string;
    bedCount: number;
    adultCount: number;
    childCount: number;
  }>;
  extraBeds?: Array<{
    bedType: string;
    bedCount: number;
    adultCount: number;
    childCount: number;
  }>;
  [key: string]: unknown;
}

interface RoomDetailsProps {
  photo?: File | string | null;
  defaultValues?: RoomTypeFormData;
  hostingId?: string;
  setIsSubmited: (isSubmited: boolean) => void;
  handleAddNew?: () => void;
}

const RoomDetails = ({
  photo,
  defaultValues,
  hostingId,
  setIsSubmited,
  handleAddNew,
}: RoomDetailsProps) => {
  const [roomPhoto, setRoomPhoto] = useState<File | string | null>(
    photo || defaultValues?.photo || null
  );
  const [roomPlanPhoto, setRoomPlanPhoto] = useState<File | string | null>(
    defaultValues?.roomPlanPhoto || null
  );
  const [savedRoomData, setSavedRoomData] =
    useState<RoomTypeApiResponse | null>(null);
  const [showCard, setShowCard] = useState(false);

  const isUpdate = !!defaultValues?.id;

  // Check if defaultValues has sections
  const hasSectionsInDefaultValues =
    defaultValues?.sections && defaultValues.sections.length > 0;

  // Form
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<RoomTypeFormData>({
    resolver: zodResolver(roomTypeSchema),
    defaultValues: {
      ...defaultValues,
      photos: defaultValues?.photos || [],
      regularBeds: hasSectionsInDefaultValues
        ? []
        : isEmpty(defaultValues?.regularBeds)
        ? [{ bedType: "" }]
        : defaultValues?.regularBeds,
      extraBeds: hasSectionsInDefaultValues
        ? []
        : isEmpty(defaultValues?.extraBeds)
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
      options: isEmpty(defaultValues?.options)
        ? [{ label: "" }]
        : defaultValues?.options,
      supplyEquipment: isEmpty(defaultValues?.supplyEquipment)
        ? [{ label: "" }]
        : defaultValues?.supplyEquipment,
      sections:
        defaultValues?.sections?.map((section: any) => ({
          ...section,
          dbId: section.id || section.dbId, // Conserver l'ID de la base de données
          regularBeds:
            section.regularBeds?.filter((bed: any) => bed.bedType) || [],
          extraBeds: section.extraBeds?.filter((bed: any) => bed.bedType) || [],
        })) || [],
      id: defaultValues?.id || undefined,
      hostingId: defaultValues?.hostingId || hostingId,
    },
  });

  const sections = watch("sections") || [];
  const hasSections = sections.filter((s: any) => !s.toDelete).length > 0;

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

      let responseData: RoomTypeApiResponse;
      try {
        responseData = await response.json();
      } catch (error) {
        throw new Error("Erreur lors de la lecture de la réponse du serveur");
      }

      setSavedRoomData(responseData);
      setShowCard(true);
      reset();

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

  const handleCreateNew = useCallback(() => {
    if (handleAddNew) {
      handleAddNew();
    }
  }, [handleAddNew]);

  const transformRoomDataForCard = useCallback(
    (data: RoomTypeApiResponse | null) => {
      if (!data) return null;

      const regularBed = data.regularBeds?.[0]
        ? {
            bedType: data.regularBeds[0].bedType || "",
            bedCount: data.regularBeds[0].bedCount || 1,
            adultCount: data.regularBeds[0].adultCount || 0,
            childCount: data.regularBeds[0].childCount || 0,
          }
        : null;

      const extraBed = data.extraBeds?.[0]
        ? {
            bedType: data.extraBeds[0].bedType || "",
            bedCount: data.extraBeds[0].bedCount || 1,
            adultCount: data.extraBeds[0].adultCount || 0,
            childCount: data.extraBeds[0].childCount || 0,
          }
        : null;

      const options = [];
      if (data.equipmentOptions) {
        Object.entries(data.equipmentOptions).forEach(([key, value]) => {
          if (value) {
            options.push({ label: key, value: key });
          }
        });
      }

      return {
        id: data.id || "temp-id",
        name: data.name || "Sans nom",
        type: data.type || "Non spécifié",
        photo:
          typeof data.photo === "string"
            ? data.photo
            : roomPhoto instanceof File
            ? URL.createObjectURL(roomPhoto)
            : null,
        totalRooms: data.totalCount || data.numberOfRoomsAllocated || 0,
        babyBed: data.equipmentOptions?.babyBed || false,
        regularBed,
        extraBed,
        options,
      };
    },
    [roomPhoto]
  );

  if (showCard && savedRoomData) {
    const cardData = transformRoomDataForCard(savedRoomData);
    return (
      <div className="flex flex-col gap-6 my-10">
        <h2 className="text-2xl font-bold text-gray-800">
          Type de chambre enregistré avec succès
        </h2>
        {cardData && <RoomTypeCard {...cardData} />}
        <div className="flex justify-center mt-4">
          <Button
            variant="primary"
            type="button"
            onClick={handleCreateNew}
            className="px-6 py-3"
          >
            Créer un nouveau type de chambre
          </Button>
        </div>
      </div>
    );
  }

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

      {/* Lits ou Sections */}
      {hasSections ? (
        <BlockTitle
          color="#C7B198"
          title="Chambres et salons"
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
          />
        </BlockTitle>
      ) : (
        <BlockTitle
          color="#C7B198"
          title="Lits"
          classNames={{
            ...blockTitleBaseClassNames,
            content:
              "bg-lightBrown relative flex-row justify-between items-end gap-4 border border-lightBrown2 rounded-b-lg bg-cover bg-center overflow-hidden",
          }}
          rightElement={
            <div className="flex items-center gap-2">
              <SettingsLink className="w-10" title="Ajouter un type de lit" />
            </div>
          }
        >
          <div className="w-full">
            <BedsSection
              register={register}
              errors={errors}
              control={control}
            />

            <div className="mt-6 pt-6 border-t border-lightBrown2">
              <RoomSectionManager
                register={register}
                errors={errors}
                control={control}
              />
            </div>
          </div>
        </BlockTitle>
      )}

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
