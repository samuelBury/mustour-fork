"use client";

import {
  Control,
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
import {
  Plus,
  Info,
  Trash2,
  ChevronDown,
  ChevronUp,
  MapPin,
} from "lucide-react";
import { HostingFormData } from "@/types/hosting";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import { useActivities } from "@/hooks/useActivities";
import { useState } from "react";

interface ActivitiesProps {
  errors: FieldErrors<HostingFormData>;
  setValue: UseFormSetValue<HostingFormData>;
  watch: UseFormWatch<HostingFormData>;
}

type ActivityCategory = "inside" | "outside";

const Activities = ({ errors, setValue, watch }: ActivitiesProps) => {
  const {
    activeTab,
    setActiveTab,
    expandedActivities,
    showAddForm,
    showInfoForm,
    newActivityName,
    setNewActivityName,
    activityDescription,
    setActivityDescription,
    currentActivities,
    addActivity,
    deleteActivity,
    updateActivityDescription,
    updateActivityDistance,
    toggleExpanded,
    toggleAddForm,
    toggleInfoForm,
    findActivityIndex,
  } = useActivities(setValue, watch);

  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);

  const tabs = [
    { key: "inside" as ActivityCategory, label: "Dans l'hôtel", icon: "🏨" },
    {
      key: "outside" as ActivityCategory,
      label: "Dehors de l'hôtel",
      icon: "🌍",
    },
  ];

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
    if (!success && newActivityName.trim()) {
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
  };

  return (
    <div className="w-1/3">
      <BlockTitle
        title="Activités"
        icon={<span className="text-lg">🎯</span>}
        color="#D97706"
        defaultFolded={false}
      >
        <div className="w-full">
          {/* Tabs */}
          <div className="flex border-b border-gray-200 mb-4">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? "border-amber-600 text-amber-600 bg-amber-50"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-6">
            {/* Activities List */}
            <div className="w-full">
              {currentActivities.length > 0 ? (
                <div className="space-y-2">
                  {/* First activity always visible */}
                  <div
                    className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedActivity === currentActivities[0].name
                        ? "bg-amber-100 border-2 border-amber-300"
                        : "bg-gray-50 hover:bg-gray-100"
                    }`}
                    onClick={() =>
                      handleActivitySelect(currentActivities[0].name)
                    }
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-medium">
                        {currentActivities[0].name}
                      </span>
                      {currentActivities.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpanded(activeTab);
                          }}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          {expandedActivities[activeTab] ? (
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
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleAddForm(activeTab);
                        }}
                        className="bg-green-500 text-white hover:bg-green-600 p-2"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="transparent"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleInfoForm(currentActivities[0].name);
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
                          deleteActivity(currentActivities[0].name);
                        }}
                        className="bg-red-500 text-white hover:bg-red-600 p-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Expanded activities */}
                  {expandedActivities[activeTab] &&
                    currentActivities.slice(1).map((activity) => (
                      <div
                        key={activity.name}
                        className={`flex items-center justify-between p-3 rounded-lg ml-4 cursor-pointer transition-colors ${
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
                              toggleInfoForm(activity.name);
                            }}
                            className=" text-yellow-800 hover:bg-yellow-600 p-2"
                          >
                            <Info className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="transparent"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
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
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => toggleAddForm(activeTab)}
                    className="mt-2"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Ajouter une activité
                  </Button>
                </div>
              )}

              {/* Add form */}
              {showAddForm[activeTab] && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        placeholder="Nom de l'activité"
                        value={newActivityName}
                        onChange={(e) => setNewActivityName(e.target.value)}
                        className="flex-1 p-2 border border-gray-300 rounded"
                      />
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleAddActivity}
                      >
                        Valider
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleAddForm(activeTab)}
                      >
                        Annuler
                      </Button>
                    </div>
                    {newActivityName && getActivityError(newActivityName) && (
                      <span className="text-red-500 text-sm">
                        {getActivityError(newActivityName)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Info forms */}
              {Object.entries(showInfoForm).map(([activityName, isShown]) => {
                if (!isShown) return null;
                const activity = currentActivities.find(
                  (a) => a.name === activityName
                );
                if (!activity) return null;

                return (
                  <div
                    key={activityName}
                    className="mt-4 p-4 bg-yellow-50 rounded-lg"
                  >
                    <h4 className="font-medium mb-2">
                      Informations - {activity.name}
                    </h4>
                    <div className="flex flex-col gap-2">
                      <textarea
                        placeholder="Description de l'activité..."
                        value={activityDescription}
                        onChange={(e) => setActivityDescription(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded resize-none"
                        rows={3}
                      />
                      {activeTab === "outside" && (
                        <div className="flex gap-2">
                          <Input
                            type="text"
                            placeholder="Distance (km)"
                            value={activity.distanceKm || ""}
                            onChange={(e) =>
                              updateActivityDistance(
                                activityName,
                                e.target.value,
                                activity.durationMinutes || ""
                              )
                            }
                            className="flex-1 p-2 border border-gray-300 rounded"
                          />
                          <Input
                            type="text"
                            placeholder="Durée (min)"
                            value={activity.durationMinutes || ""}
                            onChange={(e) =>
                              updateActivityDistance(
                                activityName,
                                activity.distanceKm || "",
                                e.target.value
                              )
                            }
                            className="flex-1 p-2 border border-gray-300 rounded"
                          />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            updateActivityDescription(
                              activityName,
                              activityDescription
                            )
                          }
                        >
                          Sauvegarder
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => toggleInfoForm(activityName)}
                        >
                          Annuler
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Map Section - Only for outside activities */}
            {activeTab === "outside" && (
              <div className="w-full">
                <div className="bg-gray-100 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="w-5 h-5 text-gray-600" />
                    <h3 className="font-medium text-gray-800">
                      {selectedActivity
                        ? `Localisation - ${selectedActivity}`
                        : "Localisation"}
                    </h3>
                  </div>
                  <div className="bg-gray-200 h-48 rounded-lg flex items-center justify-center mb-4 relative">
                    {selectedActivity ? (
                      <div className="text-center">
                        <span className="text-gray-600 font-medium">
                          {selectedActivity}
                        </span>
                        <br />
                        <span className="text-gray-500 text-sm">
                          Carte interactive
                        </span>
                      </div>
                    ) : (
                      <span className="text-gray-500">
                        Sélectionnez une activité
                      </span>
                    )}
                  </div>
                  {currentActivities.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-gray-700">
                        Distances depuis l'hôtel
                      </h4>
                      {currentActivities.map((activity) => (
                        <div
                          key={activity.name}
                          className={`flex items-center justify-between text-sm p-2 rounded cursor-pointer transition-colors ${
                            selectedActivity === activity.name
                              ? "bg-amber-100 border border-amber-300"
                              : "hover:bg-gray-50"
                          }`}
                          onClick={() => handleActivitySelect(activity.name)}
                        >
                          <span className="text-gray-600">{activity.name}</span>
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
            )}
          </div>
        </div>
      </BlockTitle>
    </div>
  );
};

export default Activities;
