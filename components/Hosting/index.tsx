"use client";

import { useState, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Rating from "@/components/Form/Rating";
import { Upload, Camera, Trash2 } from "lucide-react";
import Image from "next/image";
import {
  hostingSchema,
  HostingType,
  hostingTypeOptions,
  type HostingFormData,
} from "@/types/hosting";
import GlobalInfo from "./GlobalInfo";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import GeneralInfos from "./GeneralInfos";
import ActivitiesRestaurantsAndSalles from "./ActivitiesAndRestaurants";
import { useRouter, useSearchParams } from "next/navigation";
import BlockSelect from "@/components/BlockSelect";
import LabelBlock from "@/components/Form/LabelBlock";
import { Building, User, Building2, DollarSign } from "lucide-react";
import PersonnelFields from "@/components/Form/PersonnelFields";
import { hostingTypeSelectOptions } from "@/app/constants/hosting";
import HostingPlan from "./HostingPlan";
import RoomTypeListing from "./RoomTypeListing";
import TabButtons, { TabButtonConfig } from "../Buttons/TabButton";
import PricingPeriodForm from "./pricing/PricingPeriodForm";
import Select from "@/components/Form/Select";
import { COUNTRIES } from "@/app/constants/country";
import Header from "./Header";
import TripSelector from "@/components/Trip/TripSelector";
import ConnectedTripsHosting from "@/components/Hosting/ConnectedTrips";

const formColor = "bg-secondary after:bg-secondary";

const Hebergement = ({
  hosting,
  keyOptions,
  prefilledData,
  initialTripId = null,
}: {
  hosting?: HostingFormData;
  keyOptions?: Array<{ value: string; label: string }>;
  prefilledData?: Partial<HostingFormData>;
  initialTripId?: string | null;
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tab = searchParams.get("tab");

  const [hotelImage, setHotelImage] = useState<File | string | null>(
    hosting?.photo || null
  );
  const [deletePhoto, setDeletePhoto] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isUpdate = Boolean(hosting?.id);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
    control,
  } = useForm<HostingFormData>({
    resolver: zodResolver(hostingSchema),
    defaultValues: {
      ...hosting,
      ...prefilledData,
      tripId:
        hosting?.tripId || prefilledData?.tripId || initialTripId || undefined,
      stars: hosting?.stars || prefilledData?.stars || "1",
      hostingType:
        hosting?.hostingType ||
        prefilledData?.hostingType ||
        hostingTypeOptions[0],
    },
  });

  const ratingValue = watch("stars");
  const tripId = watch("tripId");

  const onSelectedHostingType = (value: string) => {
    if (setValue) {
      setValue("hostingType", value as HostingType, { shouldValidate: true });
    }
  };

  const onSubmit = async (data: HostingFormData) => {
    try {
      setIsSubmitting(true);
      const parsedData = hostingSchema.parse(data);
      const formData = new FormData();

      Object.entries(parsedData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (
            key === "variousInfos" ||
            key === "distances" ||
            key === "salles" ||
            key === "activities" ||
            key === "restaurants" ||
            key === "personnel"
          ) {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, value.toString());
          }
        }
      });

      if (hotelImage instanceof File) {
        formData.append("photo", hotelImage);
      } else if (deletePhoto) {
        formData.append("deletePhoto", "true");
      }

      // Ajouter le tripId si fourni
      const finalTripId = data.tripId || initialTripId;
      if (finalTripId && !isUpdate) {
        formData.append("tripId", finalTripId);
      }

      const method = isUpdate ? "PUT" : "POST";
      const url = isUpdate ? `/api/hostings/${hosting?.id}` : "/api/hostings";

      const response = await fetch(url, {
        method,
        body: formData,
      });

      if (response.status === 409) {
        toast({ title: "Hôtel déjà enregistré", status: "error" });
        return;
      }

      if (!response.ok) {
        throw new Error(`Erreur lors de l'enregistrement: ${response.status}`);
      }

      toast({
        title: isUpdate
          ? "Hôtel mis à jour avec succès"
          : "Hôtel enregistré avec succès",
        status: "success",
      });
      const jsonResponse = await response.json();

      if (!isUpdate) {
        reset();
        setHotelImage(null);
        // Si on a un tripId, rediriger vers le trip
        const finalTripId = parsedData.tripId || initialTripId;
        if (finalTripId) {
          router.push(`/dashboard/trip/${finalTripId}`);
        } else {
          router.push(`/dashboard/hebergement/${jsonResponse.id}`);
        }
      } else {
        if (jsonResponse.photo) {
          setHotelImage(jsonResponse.photo);
        }
        setDeletePhoto(false);
      }
    } catch (error) {
      toast({
        title: "Une erreur est survenue lors de l'enregistrement.",
        status: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setDeletePhoto(false);
      setHotelImage(file);
    }
  };

  const handleDeleteImage = () => {
    setHotelImage(null);
    setDeletePhoto(true);
  };

  const handleTabChange = (newTab: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", newTab);
    router.push(`?${params.toString()}`, {
      scroll: false,
    });
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const values = watch();

  return (
    <>
      <Header creationDate={hosting?.createdAt?.toLocaleDateString("fr-FR")} />
      <form
        onSubmit={handleSubmit(onSubmit, (errors) => {
          console.log("errors", errors);
          toast({
            title: "Veuillez corriger les erreurs dans le formulaire.",
            status: "error",
          });
        })}
        className="flex flex-col gap-6"
      >
        <div className="relative w-full h-[300px] bg-sky-100 rounded-md overflow-hidden">
          {hotelImage ? (
            <>
              <Image
                src={
                  hotelImage instanceof File
                    ? URL.createObjectURL(hotelImage)
                    : hotelImage
                }
                alt="Image de l'hôtel"
                fill
                className="object-cover"
              />
              <div className="absolute bottom-4 right-4 flex gap-2 z-20">
                <button
                  type="button"
                  onClick={triggerFileInput}
                  className="bg-white p-2 rounded-full shadow-md"
                >
                  <Camera className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteImage}
                  className="bg-red-500 p-2 rounded-full shadow-md"
                >
                  <Trash2 className="w-5 h-5 text-white" />
                </button>
              </div>
            </>
          ) : (
            <div className="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center">
              <p className="text-lg text-gray-500 mb-4">
                Aucune image sélectionnée
              </p>
              <button
                type="button"
                onClick={triggerFileInput}
                className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2"
              >
                <Upload className="w-5 h-5" />
                Télécharger une image
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center z-10">
            <h1 className="text-4xl font-bold text-white drop-shadow-lg">
              {values.title}
            </h1>
          </div>
        </div>
        <BlockSelect
          icon={<Building className="w-5 h-5" />}
          color="#C7B198"
          rightElement={
            <div className="flex flex-col w-full border border-black-500 rounded-md p-4">
              <div className="flex justify-between items-center">
                {values.title && (
                  <span className="text-2xl font-bold">{values.title}</span>
                )}
                <div className="flex gap-4 items-center justify-center flex-1">
                  <Rating
                    name="rating"
                    value={Number(ratingValue)}
                    className={{
                      root: "ml-2",
                    }}
                  />
                  <div className="flex gap-6 text-sm text-gray-600">
                    {values.address && (
                      <span className="font-xl font-bold">
                        <span className="text-gray-500">Adresse : </span>{" "}
                        {values.address}
                      </span>
                    )}
                    {values.city && (
                      <span className="font-xl font-bold">
                        <span className="text-gray-500">Ville : </span>{" "}
                        {values.city}
                      </span>
                    )}
                    {values.postalCode && (
                      <span className="font-xl font-bold">
                        <span className="text-gray-500">Code postal : </span>{" "}
                        {values.postalCode}
                      </span>
                    )}
                    {values.country && (
                      <span className="font-xl font-bold">
                        <span className="text-gray-500">Pays : </span>{" "}
                        {COUNTRIES.find((c) => c.value === values.country)
                          ?.name || values.country}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="flex gap-4 items-center">
                  <div className="flex flex-col gap-2">
                    <LabelBlock
                      className={{
                        label: formColor,
                      }}
                      label="Responsable"
                      error={errors.responsible?.message}
                      icon={User}
                    >
                      <Controller
                        control={control}
                        name="responsible"
                        render={({ field }) => (
                          <Select
                            {...field}
                            className="w-full p-2 outline-none bg-white"
                            options={[
                              {
                                value: "",
                                label: "Sélectionner un responsable",
                              },
                              ...(
                                values.personnel?.filter(
                                  (p) => !p.toDelete && p.name
                                ) || []
                              ).map((person) => ({
                                value: person.name,
                                label: `${person.name} - ${person.role}`,
                              })),
                            ]}
                          />
                        )}
                      />
                    </LabelBlock>

                    <PersonnelFields
                      control={control}
                      register={register}
                      errors={errors}
                      name="personnel"
                    />
                  </div>
                  <div className="p-2">
                    <TabButtons
                      currentTab={tab || "global"}
                      buttons={tabButtons}
                      onTabChange={handleTabChange}
                    />
                  </div>
                </div>
              </div>
            </div>
          }
          classNames={{
            title: "text-black font-bold",
            subContainer: "justify-start gap-2",
            container: "p-0",
            content: "p-0",
          }}
          selectOptions={hostingTypeSelectOptions}
          selectedValue={values.hostingType}
          onSelectChange={onSelectedHostingType}
        >
          {(tab === "global" || tab === null) && (
            <>
              <div className="p-4 bg-[#F0ECE3]">
                <GlobalInfo
                  values={values}
                  control={control}
                  register={register}
                  errors={errors}
                  setValue={setValue}
                />
                <div className="border border-dashed border-gray-500 rounded-lg p-4 mt-4 relative">
                  <div className="absolute -top-3 left-4 bg-[#F0ECE3] px-2">
                    <span className="text-lg font-medium text-gray-600">
                      Gestion des voyages
                    </span>
                  </div>
                  <div className="flex gap-4 mt-2">
                    <TripSelector
                      value={tripId}
                      onChange={(id) => setValue("tripId", id)}
                      showDirection={false}
                      label="Voyage associé"
                      error={errors.tripId?.message}
                    />

                    {hosting?.id && (
                      <ConnectedTripsHosting
                        hostingId={hosting.id}
                        isEdit={true}
                      />
                    )}
                  </div>
                </div>
              </div>

              <GeneralInfos
                register={register}
                errors={errors}
                values={values}
                control={control}
                keyOptions={keyOptions}
              />

              <ActivitiesRestaurantsAndSalles
                errors={errors}
                setValue={setValue}
                watch={watch}
              />

              <div className="flex justify-end mt-4">
                <Button
                  type="submit"
                  variant="primary"
                  className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? "Enregistrement..."
                    : isUpdate
                    ? "Mettre à jour"
                    : "Enregistrer"}
                </Button>
              </div>
            </>
          )}
          {tab === "plan" && <HostingPlan hosting={values} />}
          {tab === "roomType" && <RoomTypeListing hostingId={values.id} />}
          {tab === "pricing" && (
            <div className="py-4">
              <h2 className="text-2xl font-bold mb-6">Gestion tarifaire</h2>
              <PricingPeriodForm hostingId={values.id} />
            </div>
          )}
        </BlockSelect>
      </form>
    </>
  );
};

export default Hebergement;

const tabButtons: TabButtonConfig[] = [
  {
    value: "global",
    label: "Informations générales",
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    value: "roomType",
    label: "Listes des chambres",
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    value: "plan",
    label: "Plan de l'hotel",
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    value: "pricing",
    label: "Périodes tarifaires",
    icon: <DollarSign className="w-4 h-4" />,
  },
  {
    value: "retrocession",
    label: "Rétrocession",
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    value: "allotment",
    label: "Allotement",
    icon: <Building2 className="w-4 h-4" />,
  },
];
