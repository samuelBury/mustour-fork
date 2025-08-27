"use client";

import { FieldErrors, UseFormSetValue, UseFormWatch } from "react-hook-form";
import { Info, Trash2, ChevronDown, ChevronUp, MapPin } from "lucide-react";
import { HostingFormData, AddressData } from "@/types/hosting";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import { useActivities } from "@/hooks/hosting/useActivities";
import { useState } from "react";
import Image from "next/image";
import AddressMap from "@/components/AddressMap";
import GoogleAutocompletCustom from "@/components/GoogleAutocompletCustom";
import { calculateDistanceAndTime } from "@/utils/distance";

interface ActivitiesProps {
  errors: FieldErrors<HostingFormData>;
  setValue: UseFormSetValue<HostingFormData>;
  watch: UseFormWatch<HostingFormData>;
}

type ActivityCategory = "inside" | "outside";

const TOGGLE_ACTIVITY = false

const Activities = ({ errors, setValue, watch }: ActivitiesProps) => {
  const {
    activeTab,
    setActiveTab,
    expandedActivities,
    showAddForm,
    showInfoForm,
    newActivityName,
    setNewActivityName,

    addActivity,
    deleteActivity,
    updateActivityDistance,
    toggleExpanded,
    toggleAddForm,
    toggleInfoForm,
    findActivityIndex,
  } = useActivities(setValue, watch);

  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
  const [selectedActivityCoords, setSelectedActivityCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [useManualEntry, setUseManualEntry] = useState<{
    outside: boolean;
    inside: boolean;
  }>({
    outside: false,
    inside: false,
  });
  const [activityDescriptions, setActivityDescriptions] = useState<
    Record<string, string>
  >({});

  const getActivityError = (activityName: string) => {
    const activities = watch("activities") || [];
    const activityIndex = activities.findIndex(
      (activity) =>
        activity.name === activityName && activity.category === activeTab
    );
    return errors.activities?.[activityIndex]?.name?.message;
  };

  const handleAddActivity = () => {
    const success = addActivity();
    if (success) {
      setUseManualEntry((prev) => ({
        ...prev,
        [activeTab]: false,
      }));
      setNewActivityName("");
    } else if (!success && newActivityName.trim()) {
      const existingIndex = findActivityIndex(
        newActivityName.trim(),
        activeTab
      );
      if (existingIndex !== -1) {
        // L'erreur sera affichée par la validation Zod
      }
    }
  };

  const handleActivitySelect = (activityName: string) => {
    setSelectedActivity(activityName);
    const activities = watch("activities") || [];
    const activity = activities.find(
      (a) => a.name === activityName && a.category === "outside"
    );
    if (activity && activity.lat && activity.lng) {
      setSelectedActivityCoords({
        lat: activity.lat,
        lng: activity.lng,
      });
    }
  };

  const handleAddressSelected = (address: AddressData) => {
    const activityName = address.establishmentName || address.fullAddress;
    setNewActivityName(activityName);

    // Mettre à jour la sélection pour la map immédiatement
    setSelectedActivity(activityName);
    setSelectedActivityCoords({
      lat: address.lat,
      lng: address.lng,
    });

    // Ajouter l'activité avec les coordonnées de base
    const activities = [...(watch("activities") || [])];
    const existingIndex = activities.findIndex(
      (activity) =>
        activity.name === activityName && activity.category === "outside"
    );

    const newActivity = {
      name: activityName,
      category: "outside" as const,
      description: "",
      distanceKm: "Calcul en cours...",
      durationMinutes: "",
      lat: address.lat,
      lng: address.lng,
    };

    if (existingIndex === -1) {
      activities.push(newActivity);
      setValue("activities", activities);

      // Fermer le formulaire d'ajout après ajout réussi
      toggleAddForm("outside");
      setUseManualEntry((prev) => ({
        ...prev,
        outside: false,
      }));
    }

    // Calculer la distance
    const hotelLat = watch("latitude");
    const hotelLng = watch("longitude");

    if (hotelLat && hotelLng) {
      calculateDistanceAndTime(
        hotelLat,
        hotelLng,
        address.lat,
        address.lng,
        (distance, hours, minutes) => {
          const durationMinutes = (
            parseInt(hours) * 60 +
            parseInt(minutes)
          ).toString();
          const currentActivities = [...(watch("activities") || [])];
          const activityIndex = currentActivities.findIndex(
            (activity) =>
              activity.name === activityName && activity.category === "outside"
          );

          if (activityIndex !== -1) {
            currentActivities[activityIndex] = {
              ...currentActivities[activityIndex],
              distanceKm: distance,
              durationMinutes: durationMinutes,
            };
            setValue("activities", currentActivities);
          }
        }
      );
    }
  };

  const handleToggleInfoForm = (
    activityName: string,
    category: ActivityCategory
  ) => {
    if (showInfoForm === activityName) {
      // Fermer la fenêtre actuelle
      toggleInfoForm(activityName);
      setActivityDescriptions((prev) => ({
        ...prev,
        [activityName]: "",
      }));
    } else {
      // Ouvrir la nouvelle fenêtre (ferme automatiquement l'ancienne)
      const activities = watch("activities") || [];
      const activity = activities.find(
        (a) => a.name === activityName && a.category === category
      );

      setActiveTab(category);
      toggleInfoForm(activityName);
      setActivityDescriptions((prev) => ({
        ...prev,
        [activityName]: activity?.description || "",
      }));
    }
  };

  const handleUpdateActivityDescription = (
    activityName: string,
    category: ActivityCategory
  ) => {
    const description = activityDescriptions[activityName] || "";
    const activities = [...(watch("activities") || [])];
    const activityIndex = activities.findIndex(
      (activity) =>
        activity.name === activityName && activity.category === category
    );

    if (activityIndex !== -1) {
      activities[activityIndex] = {
        ...activities[activityIndex],
        description,
      };
      setValue("activities", activities);
    }

    setActivityDescriptions((prev) => ({
      ...prev,
      [activityName]: "",
    }));
    toggleInfoForm(activityName);
  };

  const getActivitiesByCategory = (category: ActivityCategory) => {
    const activities = watch("activities") || [];
    return activities.filter(
      (activity) => activity.category === category && !activity.toDelete
    );
  };

  const renderActivitiesSection = (category: ActivityCategory) => {
    const categoryActivities = getActivitiesByCategory(category);

    return (
      <div className="w-full">
        {categoryActivities.length > 0 ? (
          <div className="space-y-2">
            {/* First activity always visible */}
            <div
              className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                selectedActivity === categoryActivities[0].name
                  ? "bg-amber-100 border-2 border-amber-300"
                  : "bg-gray-50 hover:bg-gray-100"
              }`}
              onClick={() => handleActivitySelect(categoryActivities[0].name)}
            >
              <div className="flex items-center gap-3">
                <span className="font-medium">
                  {categoryActivities[0].name}
                </span>
                {categoryActivities.length > 1 && TOGGLE_ACTIVITY && (
                  <Button
                    type="button"
                    variant="transparent"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleExpanded(category);
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    {expandedActivities[category] ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="transparent"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleInfoForm(categoryActivities[0].name, category);
                  }}
                  className="text-yellow-800 hover:bg-yellow-600 p-2"
                >
                  <Info className="w-4 h-4" />
                </Button>
                <Button
                  variant="transparent"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTab(category);
                    deleteActivity(categoryActivities[0].name);
                  }}
                  className="bg-red-500 text-white hover:bg-red-600 p-2"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {expandedActivities[category] &&
              categoryActivities.slice(1).map((activity) => (
                <div
                  key={activity.name}
                  className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedActivity === activity.name
                      ? "bg-amber-100 border-2 border-amber-300"
                      : "bg-gray-50 hover:bg-gray-100"
                  }`}
                  onClick={() => handleActivitySelect(activity.name)}
                >
                  <span className="font-medium">{activity.name}</span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="transparent"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleInfoForm(activity.name, category);
                      }}
                      className="text-yellow-800 hover:bg-yellow-600 p-2"
                    >
                      <Info className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="transparent"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTab(category);
                        deleteActivity(activity.name);
                      }}
                      className="bg-red-500 text-white hover:bg-red-600 p-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>Aucune activité ajoutée</p>
          </div>
        )}

        {showAddForm[category] && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <div className="flex flex-col gap-2">
              {category === "outside" && (
                <div className="flex items-center gap-4 mb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Input
                      type="checkbox"
                      checked={useManualEntry[category]}
                      onChange={(e) =>
                        setUseManualEntry((prev) => ({
                          ...prev,
                          [category]: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">
                      Saisie manuelle (activité introuvable sur Google Maps)
                    </span>
                  </label>
                </div>
              )}
              <div className="flex gap-2">
                {category === "outside" && !useManualEntry[category] ? (
                  <GoogleAutocompletCustom
                    onAddressSelected={handleAddressSelected}
                    placeholder="Rechercher une activité"
                    className="flex-1 p-2 border border-gray-300 rounded"
                    selectedCountry={watch("country")?.toLowerCase()}
                    searchMode="establishment"
                  />
                ) : (
                  <Input
                    type="text"
                    placeholder={
                      category === "outside"
                        ? "Nom de l'activité (saisie manuelle)"
                        : "Nom de l'activité"
                    }
                    value={newActivityName}
                    onChange={(e) => setNewActivityName(e.target.value)}
                    className="flex-1 p-2 border border-gray-300 rounded"
                  />
                )}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setActiveTab(category);
                    handleAddActivity();
                  }}
                  disabled={!newActivityName.trim()}
                >
                  Valider
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    toggleAddForm(category);
                    setUseManualEntry((prev) => ({
                      ...prev,
                      [category]: false,
                    }));
                    setNewActivityName("");
                  }}
                >
                  Annuler
                </Button>
              </div>
              {newActivityName && getActivityError(newActivityName) && (
                <span className="text-red-500 text-sm">
                  {getActivityError(newActivityName)}
                </span>
              )}
              {category === "outside" && useManualEntry[category] && (
                <p className="text-xs text-gray-600 mt-1">
                  💡 En saisie manuelle, vous pourrez ajouter la distance et le
                  temps manuellement via le bouton d'information
                </p>
              )}
            </div>
          </div>
        )}

        {showInfoForm &&
          (() => {
            const activity = categoryActivities.find(
              (a) => a.name === showInfoForm
            );
            if (!activity) return null;

            return (
              <div
                key={showInfoForm}
                className="mt-4 p-4 bg-yellow-50 rounded-lg"
              >
                <h4 className="font-medium mb-2">
                  Informations - {activity.name}
                </h4>
                <div className="flex flex-col gap-2">
                  <textarea
                    placeholder="Description de l'activité..."
                    value={activityDescriptions[showInfoForm] || ""}
                    onChange={(e) =>
                      setActivityDescriptions((prev) => ({
                        ...prev,
                        [showInfoForm]: e.target.value,
                      }))
                    }
                    className="w-full p-2 border border-gray-300 rounded resize-none"
                    rows={3}
                  />
                  {category === "outside" && (
                    <div className="flex gap-2">
                      <div className="flex-1 relative">
                        <Input
                          type="text"
                          placeholder="Distance"
                          value={activity.distanceKm || ""}
                          onChange={(e) =>
                            updateActivityDistance(
                              showInfoForm,
                              e.target.value,
                              activity.durationMinutes || ""
                            )
                          }
                          className="w-full p-2 pr-12 border border-gray-300 rounded"
                        />
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm font-medium">
                          KM
                        </span>
                      </div>
                      <div className="flex-1 relative">
                        <Input
                          type="text"
                          placeholder="Durée"
                          value={activity.durationMinutes || ""}
                          onChange={(e) =>
                            updateActivityDistance(
                              showInfoForm,
                              activity.distanceKm || "",
                              e.target.value
                            )
                          }
                          className="w-full p-2 pr-16 border border-gray-300 rounded"
                        />
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm font-medium">
                          MIN
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        handleUpdateActivityDescription(showInfoForm, category)
                      }
                    >
                      Sauvegarder
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        handleToggleInfoForm(showInfoForm, category)
                      }
                    >
                      Annuler
                    </Button>
                  </div>
                </div>
              </div>
            );
          })()}
      </div>
    );
  };

  return (
    <div className="w-full">
      <BlockTitle
        title="Activités"
        icon={<span className="text-lg">🎯</span>}
        color="#C7B198"
        classNames={{
          title: "text-black font-bold pr-2",
          content: "bg-[#F0ECE3] rounded-lg",
        }}
        defaultFolded={false}
      >
        <div className="w-full">
          {/* Tab content in two columns */}
          <div className="flex gap-6">
            {/* Left column - Outside activities - 70% width */}
            <div className="w-[70%]">
              <div className="flex items-center  gap-4 mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🌍</span>
                  <h3 className="font-medium text-gray-800">
                    Dehors de l'hôtel
                  </h3>
                </div>

                <Image
                  onClick={() => {
                    setActiveTab("outside");
                    toggleAddForm("outside");
                  }}
                  src="/svgs/icons/plus.svg"
                  alt="Map"
                  className="cursor-pointer"
                  width={30}
                  height={30}
                />
              </div>

              {/* Outside activities content in flex layout */}
              <div className="flex gap-6">
                {/* Map section - left side */}
                <div className="w-1/2">
                  <div className="bg-gray-100 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <MapPin className="w-5 h-5 text-gray-600" />
                      <h3 className="font-medium text-gray-800">
                        {selectedActivity
                          ? `Localisation - ${selectedActivity}`
                          : "Localisation"}
                      </h3>
                    </div>
                    {selectedActivityCoords ? (
                      <AddressMap
                        lat={selectedActivityCoords.lat}
                        lng={selectedActivityCoords.lng}
                        zoom={15}
                        className="h-48 mb-4"
                      />
                    ) : watch("latitude") && watch("longitude") ? (
                      <AddressMap
                        lat={watch("latitude")!}
                        lng={watch("longitude")!}
                        zoom={13}
                        className="h-48 mb-4"
                      />
                    ) : (
                      <div className="bg-gray-200 h-48 rounded-lg flex items-center justify-center mb-4">
                        <span className="text-gray-500">
                          {selectedActivity
                            ? "Coordonnées manquantes"
                            : "Sélectionnez une activité"}
                        </span>
                      </div>
                    )}
                    {getActivitiesByCategory("outside").length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium text-gray-700">
                          Distances depuis l'hôtel
                        </h4>
                        {getActivitiesByCategory("outside").map((activity) => (
                          <div
                            key={activity.name}
                            className={`flex items-center justify-between text-sm p-2 rounded cursor-pointer transition-colors ${
                              selectedActivity === activity.name
                                ? "bg-amber-100 border border-amber-300"
                                : "hover:bg-gray-50"
                            }`}
                            onClick={() => handleActivitySelect(activity.name)}
                          >
                            <span className="text-gray-600">
                              {activity.name}
                            </span>
                            <div className="flex gap-2 text-xs">
                              {activity.distanceKm && (
                                <span className="bg-blue-100 px-2 py-1 rounded">
                                  {activity.distanceKm} km
                                </span>
                              )}
                              {activity.durationMinutes && (
                                <span className="bg-green-100 px-2 py-1 rounded">
                                  {activity.durationMinutes} min
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Activities list - right side */}
                <div className="w-1/2">
                  {renderActivitiesSection("outside")}
                </div>
              </div>
            </div>

            {/* Right column - Inside activities - 30% width */}
            <div className="w-[30%]">
              <div className="flex items-center  gap-4 mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🏨</span>
                  <h3 className="font-medium text-gray-800">Dans l'hôtel</h3>
                </div>

                <Image
                  onClick={() => {
                    setActiveTab("inside");
                    toggleAddForm("inside");
                  }}
                  src="/svgs/icons/plus.svg"
                  alt="Map"
                  className="cursor-pointer"
                  width={30}
                  height={30}
                />
              </div>
              {renderActivitiesSection("inside")}
            </div>
          </div>
        </div>
      </BlockTitle>
    </div>
  );
};

export default Activities;
