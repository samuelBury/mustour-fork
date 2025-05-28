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
  >({});
  const [showAddForm, setShowAddForm] = useState<Record<string, boolean>>({});
  const [showInfoForm, setShowInfoForm] = useState<Record<string, string>>({});
  const [newActivityName, setNewActivityName] = useState("");
  const [activityDescription, setActivityDescription] = useState("");

  const activities = watch("activities") || [];
  const currentActivities = activities.filter(
    (activity) => activity.category === activeTab && !activity.toDelete
  );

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
    const updatedActivities = activities.map((activity) =>
      activity.name === activityName && activity.category === activeTab
        ? { ...activity, toDelete: true }
        : activity
    );
    setValue("activities", updatedActivities);
  };

  const updateActivityDescription = (
    activityName: string,
    description: string
  ) => {
    const updatedActivities = activities.map((activity) =>
      activity.name === activityName && activity.category === activeTab
        ? { ...activity, description }
        : activity
    );
    setValue("activities", updatedActivities);
    setActivityDescription("");
    setShowInfoForm({ ...showInfoForm, [activityName]: "" });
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
    const activity = activities.find(
      (a) => a.name === activityName && a.category === activeTab
    );
    if (showInfoForm[activityName]) {
      setShowInfoForm({ ...showInfoForm, [activityName]: "" });
      setActivityDescription("");
    } else {
      setShowInfoForm({ ...showInfoForm, [activityName]: activityName });
      setActivityDescription(activity?.description || "");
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
  };
};
