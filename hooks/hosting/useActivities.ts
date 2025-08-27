import { useState } from "react";
import { UseFormSetValue, UseFormWatch } from "react-hook-form";
import { HostingFormData, Activity } from "@/types/hosting";
import { toast } from "@/components/ui/use-toast";

type ActivityCategory = "inside" | "outside";

export const useActivities = (
  setValue: UseFormSetValue<HostingFormData>,
  watch: UseFormWatch<HostingFormData>
) => {
  const [activeTab, setActiveTab] = useState<ActivityCategory>("inside");
  const [expandedActivities, setExpandedActivities] = useState<
    Record<string, boolean>
  >({
    inside: true,
    outside: true,
  });
  const [showAddForm, setShowAddForm] = useState<Record<string, boolean>>({});
  const [showInfoForm, setShowInfoForm] = useState<string>("");
  const [newActivityName, setNewActivityName] = useState("");

  const activities = watch("activities") || [];

  const findActivityIndex = (
    activityName: string,
    category: ActivityCategory
  ) => {
    return activities.findIndex(
      (activity) =>
        activity.name.toLowerCase() === activityName.toLowerCase() &&
        activity.category === category &&
        !activity.toDelete
    );
  };

  const addActivity = () => {
    if (!newActivityName.trim()) {
      return false;
    }

    const existingIndex = findActivityIndex(newActivityName.trim(), activeTab);
    if (existingIndex !== -1) {
      toast({
        title: "Activité déjà existante",
        description: "Veuillez choisir un autre nom",
        status: "error",
      });
      return false;
    }

    const newActivity: Activity[0] = {
      name: newActivityName.trim(),
      category: activeTab,
      description: "",
      ...(activeTab === "outside" && {
        distanceKm: "",
        durationMinutes: "",
      }),
    };

    const updatedActivities = [...activities, newActivity];
    setValue("activities", updatedActivities);
    setNewActivityName("");
    setShowAddForm({ ...showAddForm, [activeTab]: false });
    return true;
  };

  const deleteActivity = (activityName: string) => {
    console.log("deleteActivity", activityName);
    const updatedActivities = activities.map((activity) =>
      activity.name === activityName && activity.category === activeTab
        ? { ...activity, toDelete: true }
        : activity
    );
    console.log("updatedActivities", updatedActivities);
    setValue("activities", updatedActivities);
  };

  const updateActivityDistance = (
    activityName: string,
    distanceKm: string,
    durationMinutes: string
  ) => {
    const updatedActivities = activities.map((activity) =>
      activity.name === activityName && activity.category === activeTab
        ? { ...activity, distanceKm, durationMinutes }
        : activity
    );
    setValue("activities", updatedActivities);
  };

  const toggleExpanded = (category: string) => {
    setExpandedActivities((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const toggleAddForm = (category: string) => {
    setShowAddForm((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
    setNewActivityName("");
  };

  const toggleInfoForm = (activityName: string) => {
    if (showInfoForm === activityName) {
      setShowInfoForm("");
    } else {
      setShowInfoForm(activityName);
    }
  };

  return {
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
  };
};
