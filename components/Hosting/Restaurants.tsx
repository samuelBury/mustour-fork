"use client";

import { FieldErrors, UseFormSetValue, UseFormWatch } from "react-hook-form";
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Edit,
  Check,
} from "lucide-react";
import { HostingFormData } from "@/types/hosting";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { useRestaurants } from "@/hooks/useRestaurants";
import { useState } from "react";
import { toast } from "@/components/ui/use-toast";
import Image from "next/image";

interface RestaurantsProps {
  errors: FieldErrors<HostingFormData>;
  setValue: UseFormSetValue<HostingFormData>;
  watch: UseFormWatch<HostingFormData>;
}

const Restaurants = ({ errors, setValue, watch }: RestaurantsProps) => {
  const {
    expandedRestaurants,
    showAddForm,
    newRestaurantName,
    setNewRestaurantName,
    numberOfRooms,
    setNumberOfRooms,
    numberOfPersons,
    setNumberOfPersons,
    roomNames,
    setRoomNames,
    currentRestaurants,
    addRestaurant,
    deleteRestaurant,
    toggleExpanded,
    toggleAddForm,
    findRestaurantIndex,
  } = useRestaurants(setValue, watch);

  console.log("currentRestaurants", currentRestaurants);

  const [editingRestaurant, setEditingRestaurant] = useState<string | null>(
    null
  );
  const [editingName, setEditingName] = useState("");
  const [editingNumberOfRooms, setEditingNumberOfRooms] = useState("");
  const [editingNumberOfPersons, setEditingNumberOfPersons] = useState("");
  const [editingRoomNames, setEditingRoomNames] = useState<string[]>([]);

  const getRestaurantError = (restaurantName: string) => {
    const restaurants = watch("restaurants") || [];
    const restaurantIndex = restaurants.findIndex(
      (restaurant) => restaurant.name === restaurantName
    );
    return errors.restaurants?.[restaurantIndex]?.name?.message;
  };

  const handleAddRestaurant = () => {
    const success = addRestaurant();
    if (!success && newRestaurantName.trim()) {
      const existingIndex = findRestaurantIndex(newRestaurantName.trim());
      if (existingIndex !== -1) {
        toast({
          title: "Restaurant déjà existant",
          description: "Veuillez choisir un autre nom",
          status: "error",
        });
      }
    }
  };

  const startEditing = (restaurant: any) => {
    setEditingRestaurant(restaurant.name);
    setEditingName(restaurant.name);
    setEditingNumberOfRooms(restaurant.numberOfRooms || "");
    setEditingNumberOfPersons(restaurant.numberOfPersons || "");

    // Si le restaurant a un numberOfRooms, créer les inputs correspondants
    const numRooms = parseInt(restaurant.numberOfRooms) || 0;
    if (numRooms > 0) {
      const roomNames = Array(numRooms)
        .fill("")
        .map((_, index) => restaurant.rooms?.[index]?.name || "");
      setEditingRoomNames(roomNames);
    } else {
      setEditingRoomNames(
        restaurant.rooms?.map((room: any) => room.name) || []
      );
    }
  };

  const saveEditing = () => {
    if (!editingRestaurant) return;

    const restaurants = watch("restaurants") || [];
    const currentRestaurant = restaurants.find(
      (r) => r.name === editingRestaurant
    );

    const updatedRestaurants = restaurants.map((restaurant) =>
      restaurant.name === editingRestaurant
        ? {
            ...restaurant,
            name: editingName.trim(),
            numberOfRooms: editingNumberOfRooms || undefined,
            numberOfPersons: editingNumberOfPersons || undefined,
            rooms: editingRoomNames
              .filter((name) => name.trim())
              .map((name, index) => {
                // Préserver les données existantes si la salle existe déjà
                const existingRoom = currentRestaurant?.rooms?.[index];
                return existingRoom
                  ? {
                      ...existingRoom,
                      name: name.trim(),
                    }
                  : { name: name.trim() };
              }),
          }
        : restaurant
    );
    setValue("restaurants", updatedRestaurants);
    setEditingRestaurant(null);
  };

  const cancelEditing = () => {
    setEditingRestaurant(null);
    setEditingName("");
    setEditingNumberOfRooms("");
    setEditingNumberOfPersons("");
    setEditingRoomNames([]);
  };

  const handleEditingNumberOfRoomsChange = (value: string) => {
    setEditingNumberOfRooms(value);
    const numRooms = parseInt(value) || 0;
    if (numRooms > 0) {
      const newRoomNames = Array(numRooms)
        .fill("")
        .map((_, index) => editingRoomNames[index] || "");
      setEditingRoomNames(newRoomNames);
    } else {
      setEditingRoomNames([]);
    }
  };

  return (
    <div className="w-1/2">
      <BlockTitle
        title="Restaurants"
        icon={<span className="text-lg">🍽️</span>}
        color="#C7B198"
        defaultFolded={false}
        rightElementOutside={
          <div className="flex ml-4 items-center gap-4">
            <LabelBlock
              label="Nombre"
              className={{
                label: "bg-secondary after:bg-secondary",
              }}
            >
              <Input
                type="number"
                value={currentRestaurants.length.toString()}
                readOnly
                className="w-20 p-2 text-center bg-gray-100"
              />
            </LabelBlock>

            <Image
              onClick={toggleAddForm}
              src="/svgs/icons/plus.svg"
              alt="Ajouter un restaurant"
              width={40}
              height={40}
            />
          </div>
        }
      >
        <div className="w-full">
          {currentRestaurants.length > 0 ? (
            <div className="space-y-2">
              {/* First restaurant always visible */}
              <div className="bg-gray-50 p-3 rounded-lg">
                {editingRestaurant === currentRestaurants[0].name ? (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 p-2 border border-gray-300 rounded"
                        placeholder="Nom du restaurant"
                      />
                      <Input
                        type="number"
                        value={editingNumberOfRooms}
                        onChange={(e) =>
                          handleEditingNumberOfRoomsChange(e.target.value)
                        }
                        className="w-32 p-2 border border-gray-300 rounded"
                        placeholder="Nb salles"
                      />
                      <Input
                        type="number"
                        value={editingNumberOfPersons}
                        onChange={(e) =>
                          setEditingNumberOfPersons(e.target.value)
                        }
                        className="w-32 p-2 border border-gray-300 rounded"
                        placeholder="Nb pers."
                      />
                    </div>

                    {(editingRoomNames.length > 0 ||
                      parseInt(editingNumberOfRooms) > 0) && (
                      <div className="space-y-2">
                        <h5 className="text-sm font-medium text-gray-700">
                          Noms des salles :
                        </h5>
                        {editingRoomNames.map((roomName, index) => (
                          <div key={index} className="flex gap-2 items-center">
                            <span className="text-sm text-gray-500 w-16">
                              Salle {index + 1}:
                            </span>
                            <Input
                              type="text"
                              value={roomName}
                              onChange={(e) => {
                                const newRoomNames = [...editingRoomNames];
                                newRoomNames[index] = e.target.value;
                                setEditingRoomNames(newRoomNames);
                              }}
                              className="flex-1 p-2 border border-gray-300 rounded"
                              placeholder={`Nom de la salle ${index + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={saveEditing}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Sauvegarder
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={cancelEditing}
                      >
                        Annuler
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">
                        {currentRestaurants[0].name}
                      </span>
                      {currentRestaurants[0].numberOfRooms && (
                        <span className="text-sm text-gray-500 bg-gray-200 px-2 py-1 rounded">
                          {currentRestaurants[0].numberOfRooms} salles
                        </span>
                      )}
                      {currentRestaurants[0].numberOfPersons && (
                        <span className="text-sm text-gray-500 bg-blue-200 px-2 py-1 rounded">
                          {currentRestaurants[0].numberOfPersons} pers.
                        </span>
                      )}
                      {currentRestaurants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => toggleExpanded("restaurants")}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          {expandedRestaurants["restaurants"] ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="transparent"
                        size="sm"
                        onClick={() => startEditing(currentRestaurants[0])}
                        className="text-blue-800 hover:bg-blue-600 p-2"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="transparent"
                        size="sm"
                        onClick={() =>
                          deleteRestaurant(currentRestaurants[0].name)
                        }
                        className="bg-red-500 text-white hover:bg-red-600 p-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Expanded restaurants */}
              {expandedRestaurants["restaurants"] &&
                currentRestaurants.slice(1).map((restaurant) => (
                  <div
                    key={restaurant.name}
                    className="bg-gray-50 p-3 rounded-lg ml-4"
                  >
                    {editingRestaurant === restaurant.name ? (
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          <Input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="flex-1 p-2 border border-gray-300 rounded"
                            placeholder="Nom du restaurant"
                          />
                          <Input
                            type="number"
                            value={editingNumberOfRooms}
                            onChange={(e) =>
                              handleEditingNumberOfRoomsChange(e.target.value)
                            }
                            className="w-32 p-2 border border-gray-300 rounded"
                            placeholder="Nb salles"
                          />
                          <Input
                            type="number"
                            value={editingNumberOfPersons}
                            onChange={(e) =>
                              setEditingNumberOfPersons(e.target.value)
                            }
                            className="w-32 p-2 border border-gray-300 rounded"
                            placeholder="Nb pers."
                          />
                        </div>

                        {(editingRoomNames.length > 0 ||
                          parseInt(editingNumberOfRooms) > 0) && (
                          <div className="space-y-2">
                            <h5 className="text-sm font-medium text-gray-700">
                              Noms des salles :
                            </h5>
                            {editingRoomNames.map((roomName, index) => (
                              <div
                                key={index}
                                className="flex gap-2 items-center"
                              >
                                <span className="text-sm text-gray-500 w-16">
                                  Salle {index + 1}:
                                </span>
                                <Input
                                  type="text"
                                  value={roomName}
                                  onChange={(e) => {
                                    const newRoomNames = [...editingRoomNames];
                                    newRoomNames[index] = e.target.value;
                                    setEditingRoomNames(newRoomNames);
                                  }}
                                  className="flex-1 p-2 border border-gray-300 rounded"
                                  placeholder={`Nom de la salle ${index + 1}`}
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={saveEditing}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Sauvegarder
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={cancelEditing}
                          >
                            Annuler
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{restaurant.name}</span>
                          {restaurant.numberOfRooms && (
                            <span className="text-sm text-gray-500 bg-gray-200 px-2 py-1 rounded">
                              {restaurant.numberOfRooms} salles
                            </span>
                          )}
                          {restaurant.numberOfPersons && (
                            <span className="text-sm text-gray-500 bg-blue-200 px-2 py-1 rounded">
                              {restaurant.numberOfPersons} pers.
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="transparent"
                            size="sm"
                            onClick={() => startEditing(restaurant)}
                            className="text-blue-800 hover:bg-blue-600 p-2"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="transparent"
                            size="sm"
                            onClick={() => deleteRestaurant(restaurant.name)}
                            className="bg-red-500 text-white hover:bg-red-600 p-2"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Aucun restaurant ajouté</p>
            </div>
          )}

          {/* Add form */}
          {showAddForm && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex flex-col gap-3">
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Nom du restaurant"
                    value={newRestaurantName}
                    onChange={(e) => setNewRestaurantName(e.target.value)}
                    className="w-2/4 p-2 border border-gray-300 rounded"
                  />
                  <Input
                    type="number"
                    placeholder="Nombre de salles"
                    value={numberOfRooms}
                    onChange={(e) => setNumberOfRooms(e.target.value)}
                    className="w-1/4 p-2 border border-gray-300 rounded"
                  />
                  <Input
                    type="number"
                    placeholder="Nb personnes"
                    value={numberOfPersons}
                    onChange={(e) => setNumberOfPersons(e.target.value)}
                    className="w-1/4 p-2 border border-gray-300 rounded"
                  />
                </div>

                {/* Room names */}
                {roomNames.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-700">
                      Noms des salles :
                    </h4>
                    {roomNames.map((roomName, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <span className="text-sm text-gray-500 w-16">
                          Salle {index + 1}:
                        </span>
                        <Input
                          type="text"
                          placeholder={`Nom de la salle ${index + 1}`}
                          value={roomName}
                          onChange={(e) => {
                            const newRoomNames = [...roomNames];
                            newRoomNames[index] = e.target.value;
                            setRoomNames(newRoomNames);
                          }}
                          className="flex-1 p-2 border border-gray-300 rounded"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAddRestaurant}
                  >
                    Valider
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={toggleAddForm}
                  >
                    Annuler
                  </Button>
                </div>
                {newRestaurantName && getRestaurantError(newRestaurantName) && (
                  <span className="text-red-500 text-sm">
                    {getRestaurantError(newRestaurantName)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </BlockTitle>
    </div>
  );
};

export default Restaurants;
