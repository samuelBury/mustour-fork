"use client";

import useSWR from "swr";
import Button from "@/components/Button";
import { File } from "lucide-react";
import RoomDetails from "./RoomDetails/index";
import { useState, useEffect } from "react";
import { RoomTypeFormData } from "@/types/hosting";
import { toast } from "@/components/ui/use-toast";
import { useHostingContext } from "@/contexts/hostingContext";
import RoomTypeCard from "./RoomTypeCard";
import AgeTypeCombination from "./Combinations/AgeTypeCombination";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type RoomTypeListingProps = {
  hostingId: string;
};

type TabType = "roomTypes" | "combinations";

const RoomTypeListing = ({ hostingId }: RoomTypeListingProps) => {
  const { setSettings } = useHostingContext();

  const [selectedRoomType, setSelectedRoomType] =
    useState<RoomTypeFormData | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [isSubmited, setIsSubmited] = useState(false);
  const [formChanged, setFormChanged] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("combinations");

  const { data: settingsData } = useSWR("/api/settings/room-type", fetcher, {
    revalidateOnFocus: true,
  });

  useEffect(() => {
    if (settingsData) {
      setSettings(settingsData);
    }
  }, [settingsData, setSettings]);

  const {
    data: roomTypesData,
    isLoading: roomTypesLoading,
    mutate: mutateRoomTypes,
  } = useSWR(
    hostingId ? `/api/hostings/roomType?hostingId=${hostingId}` : null,
    fetcher,
    {
      revalidateOnFocus: true,
    }
  );

  const handleDuplicate = async (roomTypeId: string) => {
    setIsLoading(true);
    const response = await fetch(`/api/hostings/roomType?id=${roomTypeId}`, {
      method: "PATCH",
    });

    if (!response.ok) {
      const errorData = await response.json();
      setIsLoading(false);
      toast({
        title: "Erreur lors de la duplication.",
        description: errorData.message || `Erreur lors de la duplication.`,
        status: "error",
      });
    }

    mutateRoomTypes();
    setIsLoading(false);
  };

  const handleDelete = async (roomTypeId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce type de chambre ?")) {
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch(`/api/hostings/roomType?id=${roomTypeId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        toast({
          title: "Erreur lors de la suppression.",
          description: errorData.message || `Erreur lors de la suppression.`,
          status: "error",
        });
      }

      mutateRoomTypes();
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
    }
    setIsLoading(false);
  };

  const handleEdit = (roomType: RoomTypeFormData) => {
    const formData: RoomTypeFormData = {
      id: roomType.id,
      name: roomType.name || "",
      type: roomType.type || "",
      totalRooms: roomType.totalRooms,
      numberOfRoomsAllocated: roomType.numberOfRoomsAllocated,
      size: roomType.size,
      cleaningTimeStart: roomType.cleaningTimeStart || "",
      cleaningTimeEnd: roomType.cleaningTimeEnd || "",
      maxOccupancy: roomType.maxOccupancy,
      adults: roomType.adults,
      children: roomType.children,
      infants: roomType.infants,
      arrivalTime: roomType.arrivalTime || "",
      departureTime: roomType.departureTime || "",
      minStay: roomType.minStay,
      maxStay: roomType.maxStay,
      description: roomType.description || "",
      price: roomType.price,
      capacity: roomType.capacity,
      photo: roomType.photo || null,
      roomPlanPhoto: roomType.roomPlanPhoto || null,
      regularBeds: roomType.regularBeds || [],
      extraBeds: roomType.extraBeds || [],
      babyBed: roomType.babyBed || false,
      equipmentOptions:
        roomType.equipementOptionValues?.reduce(
          (acc: Record<string, boolean>, option: any) => ({
            ...acc,
            [option.name]: option.value,
          }),
          {}
        ) || {},
      options: roomType.options || [],
      supplyEquipment: roomType.supplyEquipment || [],
      photos:
        roomType.photos?.map((photo: any) => ({
          id: photo.id,
          description: photo.description || "",
          file: photo.fileUrl,
          dbId: photo.id,
        })) || [],
      hostingId: hostingId,
    };

    setSelectedRoomType(formData);
    setShowForm(true);
    setFormChanged(true);
  };

  const handleAddNew = () => {
    setSelectedRoomType(null);
    setShowForm(true);
    setFormChanged(true);
  };

  const handleBackToList = async () => {
    if (formChanged && !isSubmited) {
      const confirmLeave = confirm(
        "Des modifications non sauvegardées seront perdues. Voulez-vous vraiment quitter ?"
      );
      if (!confirmLeave) {
        return;
      }
    }

    setShowForm(false);
    setSelectedRoomType(null);
    mutateRoomTypes();
  };

  const handleFormChange = () => {
    setFormChanged(true);
  };

  const handleTabChange = (tab: TabType) => {
    if (showForm) {
      const confirmLeave = confirm(
        "Des modifications non sauvegardées seront perdues. Voulez-vous vraiment changer d'onglet ?"
      );
      if (!confirmLeave) {
        return;
      }
      setShowForm(false);
      setSelectedRoomType(null);
    }
    setActiveTab(tab);
  };

  if (!hostingId) {
    return (
      <div className="text-center py-8">
        Veuillez enregistrer un hébergement avant de pouvoir ajouter des types
        de chambre.
      </div>
    );
  }

  if (showForm) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <Button
            type="button"
            onClick={handleBackToList}
            variant="outline"
            className="mb-4"
          >
            ← Retour à la liste
          </Button>
          <h2 className="text-[2rem] font-bold">
            {selectedRoomType
              ? "Modifier le type de chambre"
              : "Ajouter un type de chambre"}
          </h2>
        </div>
        <div onChange={handleFormChange}>
          <RoomDetails
            setIsSubmited={setIsSubmited}
            hostingId={hostingId}
            defaultValues={selectedRoomType || undefined}
            photo={selectedRoomType?.photo || null}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {isLoading && (
        <div className="absolute inset-0 bg-gray-100 bg-opacity-50 backdrop-blur-[3px] flex justify-center items-center z-50 pointer-events-none">
          <span className="text-lg font-semibold text-gray-700">
            Opération en cours...
          </span>
        </div>
      )}

      <div className={`${isLoading ? "opacity-80 pointer-events-none" : ""}`}>
        <div className="flex flex-col gap-4">
          <div className="border-b border-gray-200 mb-4">
            <ul className="flex flex-wrap -mb-px text-sm font-medium text-center">
              <li className="mr-2">
                <Button
                  variant="transparent"
                  onClick={() => handleTabChange("roomTypes")}
                  className={`inline-block p-4 rounded-t-lg ${
                    activeTab === "roomTypes"
                      ? "border-b-2 border-blue-500 text-blue-600"
                      : "border-b-2 border-transparent hover:text-gray-600 hover:border-gray-300"
                  }`}
                >
                  Types de chambres
                </Button>
              </li>
              <li className="mr-2">
                <Button
                  variant="transparent"
                  onClick={() => handleTabChange("combinations")}
                  className={`inline-block p-4 rounded-t-lg ${
                    activeTab === "combinations"
                      ? "border-b-2 border-blue-500 text-blue-600"
                      : "border-b-2 border-transparent hover:text-gray-600 hover:border-gray-300"
                  }`}
                >
                  Combinaisons
                </Button>
              </li>
            </ul>
          </div>

          {activeTab === "roomTypes" ? (
            <>
              <div className="flex justify-between items-center gap-2">
                <h2 className="text-[2.5rem] font-bold">Types de chambres</h2>
                <Button
                  type="button"
                  variant="primary"
                  className="text-white"
                  onClick={handleAddNew}
                >
                  <File className="w-4 h-4 mr-2" />
                  Ajouter un type de chambre
                </Button>
              </div>

              {roomTypesLoading ? (
                <div className="text-center py-8">
                  Chargement des types de chambres...
                </div>
              ) : roomTypesData?.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg">
                  <p className="text-gray-500">
                    Aucun type de chambre ajouté pour cet hébergement.
                  </p>
                  <p className="text-gray-500 mt-2">
                    Cliquez sur "Ajouter un type de chambre" pour commencer.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {roomTypesData?.map((roomType: RoomTypeFormData) => {
                    const regularBed =
                      roomType?.regularBeds && roomType?.regularBeds?.length > 0
                        ? {
                            bedType: roomType.regularBeds[0].bedType || "",
                            bedCount: roomType.regularBeds[0].bedCount || 0,
                            adultCount: roomType.regularBeds[0].adultCount || 0,
                            childCount: roomType.regularBeds[0].childCount || 0,
                          }
                        : null;

                    const extraBed =
                      roomType?.extraBeds && roomType?.extraBeds?.length > 0
                        ? {
                            bedType: roomType.extraBeds[0].bedType || "",
                            bedCount: roomType.extraBeds[0].bedCount || 0,
                            adultCount: roomType.extraBeds[0].adultCount || 0,
                            childCount: roomType.extraBeds[0].childCount || 0,
                          }
                        : null;

                    return (
                      <RoomTypeCard
                        key={roomType.id}
                        id={roomType.id}
                        name={roomType.name || ""}
                        type={roomType.type || ""}
                        photo={roomType.photo as string | null}
                        totalRooms={roomType.totalRooms || 0}
                        allocatedRooms={roomType.numberOfRoomsAllocated || 0}
                        leftRoomsToAssign={roomType.leftRoomsToAssign || 0}
                        regularBed={regularBed}
                        extraBed={extraBed}
                        babyBed={roomType.babyBed || false}
                        options={roomType?.equipementOptionValues?.map(
                          (option) => ({
                            label: option.name,
                            value: option.value,
                          })
                        )}
                        onEdit={() => handleEdit(roomType)}
                        onDelete={() => handleDelete(roomType.id)}
                        onDuplicate={() => handleDuplicate(roomType.id)}
                      />
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <AgeTypeCombination hostingId={hostingId} />
          )}
        </div>
      </div>
    </div>
  );
};

export default RoomTypeListing;
