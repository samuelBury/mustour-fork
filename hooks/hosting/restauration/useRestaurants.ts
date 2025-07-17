import { useState } from "react";
import { UseFormSetValue, UseFormWatch } from "react-hook-form";
import { HostingFormData, Restaurant } from "@/types/hosting";

export const useRestaurants = (
  setValue: UseFormSetValue<HostingFormData>,
  watch: UseFormWatch<HostingFormData>
) => {
  const [expandedRestaurants, setExpandedRestaurants] = useState<
    Record<string, boolean>
  >({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRestaurantName, setNewRestaurantName] = useState("");
  const [numberOfRooms, setNumberOfRooms] = useState("");
  const [numberOfPersons, setNumberOfPersons] = useState("");
  const [roomNames, setRoomNames] = useState<string[]>([]);

  const restaurants = watch("restaurants") || [];
  const currentRestaurants = restaurants.filter(
    (restaurant) => !restaurant.toDelete
  );

  const findRestaurantIndex = (restaurantName: string) => {
    return restaurants.findIndex(
      (restaurant) =>
        restaurant.name.toLowerCase() === restaurantName.toLowerCase() &&
        !restaurant.toDelete
    );
  };

  const addRestaurant = () => {
    if (!newRestaurantName.trim()) {
      return false;
    }

    const existingIndex = findRestaurantIndex(newRestaurantName.trim());
    if (existingIndex !== -1) {
      return false;
    }

    const newRestaurant: Restaurant[0] = {
      name: newRestaurantName.trim(),
      numberOfRooms: numberOfRooms || undefined,
      numberOfPersons: numberOfPersons || undefined,
      rooms: roomNames
        .filter((name) => name.trim())
        .map((name) => ({
          name: name.trim(),
        })),
    };

    const updatedRestaurants = [...restaurants, newRestaurant];
    setValue("restaurants", updatedRestaurants);
    setNewRestaurantName("");
    setNumberOfRooms("");
    setNumberOfPersons("");
    setRoomNames([]);
    setShowAddForm(false);
    return true;
  };

  const deleteRestaurant = (restaurantName: string) => {
    const updatedRestaurants = restaurants.map((restaurant) =>
      restaurant.name === restaurantName
        ? { ...restaurant, toDelete: true }
        : restaurant
    );
    setValue("restaurants", updatedRestaurants);
  };

  const toggleExpanded = (restaurantName: string) => {
    setExpandedRestaurants((prev) => ({
      ...prev,
      [restaurantName]: !prev[restaurantName],
    }));
  };

  const toggleAddForm = () => {
    setShowAddForm(!showAddForm);
    setNewRestaurantName("");
    setNumberOfRooms("");
    setNumberOfPersons("");
    setRoomNames([]);
  };

  const handleNumberOfRoomsChange = (value: string) => {
    setNumberOfRooms(value);
    const numRooms = parseInt(value) || 0;
    if (numRooms > 0) {
      const newRoomNames = Array(numRooms)
        .fill("")
        .map((_, index) => roomNames[index] || "");
      setRoomNames(newRoomNames);
    } else {
      setRoomNames([]);
    }
  };

  return {
    expandedRestaurants,
    showAddForm,
    newRestaurantName,
    setNewRestaurantName,
    numberOfRooms,
    setNumberOfRooms: handleNumberOfRoomsChange,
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
  };
};
