import Button from "@/components/Button";
import { File, Edit, Trash2, Home, Bed } from "lucide-react";
import RoomDetails from "./RoomDetails/index";
import { useState, useEffect, useCallback } from "react";
import { RoomTypeFormData } from "@/types/hosting";
import LabelBlock from "../Form/LabelBlock";
import Image from "next/image";

type RoomTypeListingProps = {
  hostingId: string;
};

const RoomTypeListing = ({ hostingId }: RoomTypeListingProps) => {
  const [roomTypes, setRoomTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoomType, setSelectedRoomType] =
    useState<RoomTypeFormData | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [formChanged, setFormChanged] = useState(false);

  // Afficher une notification
  const showNotification = (message: string, type: "success" | "error") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Charger les types de chambres
  const fetchRoomTypes = useCallback(async () => {
    if (!hostingId) return;

    try {
      setLoading(true);
      const response = await fetch(
        `/api/hostings/roomType?hostingId=${hostingId}`
      );

      if (!response.ok) {
        throw new Error(
          `Erreur lors du chargement des types de chambres: ${response.status}`
        );
      }

      const data = await response.json();
      setRoomTypes(data);
    } catch (error) {
      console.error("Erreur:", error);
      showNotification(
        "Erreur lors du chargement des types de chambres",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [hostingId]);

  // Charger les types de chambres au chargement du composant
  useEffect(() => {
    fetchRoomTypes();
  }, [fetchRoomTypes]);

  // Supprimer un type de chambre
  const handleDelete = async (roomTypeId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce type de chambre ?")) {
      return;
    }

    try {
      const response = await fetch(`/api/hostings/roomType?id=${roomTypeId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Erreur lors de la suppression: ${response.status}`
        );
      }

      // Mettre à jour la liste
      setRoomTypes(roomTypes.filter((room) => room.id !== roomTypeId));

      showNotification("Type de chambre supprimé avec succès", "success");
    } catch (error) {
      console.error("Erreur:", error);
      showNotification("Erreur lors de la suppression", "error");
    }
  };

  // Éditer un type de chambre
  const handleEdit = (roomType: any) => {
    // Convertir le format de l'API au format du formulaire
    const formData: RoomTypeFormData = {
      id: roomType.id,
      name: roomType.name || "",
      type: roomType.type || "",
      numberOfRooms: roomType.numberOfRooms,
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
      equipmentOptions:
        roomType.equipmentOptions?.reduce(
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
    setFormChanged(false);
  };

  // Ajouter un nouveau type de chambre
  const handleAddNew = () => {
    setSelectedRoomType(null);
    setShowForm(true);
    setFormChanged(false);
  };

  // Retour à la liste et rafraîchissement des données
  const handleBackToList = async () => {
    // Si le formulaire a été modifié, demander confirmation
    if (formChanged) {
      const confirmLeave = confirm(
        "Des modifications non sauvegardées seront perdues. Voulez-vous vraiment quitter ?"
      );
      if (!confirmLeave) {
        return;
      }
    }

    setShowForm(false);
    setSelectedRoomType(null);
    await fetchRoomTypes();
    showNotification("Liste des types de chambres mise à jour", "success");
  };

  // Fonction pour suivre les changements du formulaire
  const handleFormChange = () => {
    setFormChanged(true);
  };

  // Si le formulaire est affiché
  if (showForm) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <Button onClick={handleBackToList} variant="outline" className="mb-4">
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
            hostingId={hostingId}
            defaultValues={selectedRoomType || undefined}
            photo={selectedRoomType?.photo || null}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {notification && (
        <div
          className={`p-3 rounded-md mb-4 ${
            notification.type === "success"
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {notification.message}
        </div>
      )}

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

      {loading ? (
        <div className="text-center py-8">
          Chargement des types de chambres...
        </div>
      ) : roomTypes.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-lg">
          <p className="text-gray-500">
            Aucun type de chambre n'a été ajouté pour cet hébergement.
          </p>
          <p className="text-gray-500 mt-2">
            Cliquez sur "Ajouter un type de chambre" pour commencer.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {roomTypes.map((roomType) => (
            <div
              key={roomType.id}
              className="border rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex">
                {/* Image à gauche */}
                <div className="relative w-[200px] h-[150px] flex-shrink-0">
                  {roomType.photo ? (
                    <Image
                      src={roomType.photo}
                      alt={roomType.name || "Type de chambre"}
                      fill
                      style={{ objectFit: "cover" }}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full bg-gray-200">
                      <Home className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                </div>

                {/* Contenu principal */}
                <div className="flex-1 p-4">
                  <div className="flex justify-between items-start">
                    <h3 className="text-2xl font-bold">
                      {roomType.name || "Sans nom"}
                    </h3>
                    <div className="flex gap-2">
                      <LabelBlock
                        label="Type"
                        className={{
                          container: "text-sm",
                          label: "bg-slate-600 after:bg-slate-600",
                          content: "min-w-[100px]",
                        }}
                      >
                        <span className="px-2">
                          {roomType.type || "Non spécifié"}
                        </span>
                      </LabelBlock>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center text-gray-600">
                    <div className="flex items-center mr-6">
                      <Bed className="w-4 h-4 mr-1" />
                      <span>
                        Nombre total de Chambres:{" "}
                        {roomType.numberOfRooms || "0"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 text-gray-600">
                    <span className="text-red-500">Reste à paramétrer : </span>
                  </div>
                </div>

                {/* Actions à droite */}
                <div className="flex flex-col justify-between p-4 border-l">
                  <Button
                    variant="outline"
                    size="sm"
                    className="mb-2"
                    onClick={() => handleEdit(roomType)}
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Modifier
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="bg-red-500 hover:bg-red-600 text-white"
                    onClick={() => handleDelete(roomType.id)}
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Supprimer
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RoomTypeListing;
