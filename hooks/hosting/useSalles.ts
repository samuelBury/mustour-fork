import { useState } from "react";
import { UseFormSetValue, UseFormWatch } from "react-hook-form";
import { HostingFormData, Salle } from "@/types/hosting";

export const useSalles = (
  setValue: UseFormSetValue<HostingFormData>,
  watch: UseFormWatch<HostingFormData>
) => {
  const [expandedSalles, setExpandedSalles] = useState<Record<string, boolean>>(
    {}
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [showInfoForm, setShowInfoForm] = useState<string>("");
  const [newSalleName, setNewSalleName] = useState("");

  const salles = watch("salles") || [];
  const currentSalles = salles.filter((salle) => !salle.toDelete);

  const findSalleIndex = (salleName: string) => {
    return salles.findIndex(
      (salle) =>
        salle.name.toLowerCase() === salleName.toLowerCase() && !salle.toDelete
    );
  };

  const addSalle = () => {
    if (!newSalleName.trim()) {
      return false;
    }

    const existingIndex = findSalleIndex(newSalleName.trim());
    if (existingIndex !== -1) {
      return false;
    }

    const newSalle: Salle[0] = {
      name: newSalleName.trim(),
    };

    const updatedSalles = [...salles, newSalle];
    setValue("salles", updatedSalles);
    setNewSalleName("");
    setShowAddForm(false);
    return true;
  };

  const deleteSalle = (salleName: string) => {
    const updatedSalles = salles.map((salle) =>
      salle.name === salleName ? { ...salle, toDelete: true } : salle
    );
    setValue("salles", updatedSalles);
  };

  const updateSalleDescription = (salleName: string, description: string) => {
    const updatedSalles = salles.map((salle) =>
      salle.name === salleName ? { ...salle, description } : salle
    );
    setValue("salles", updatedSalles);
  };

  const toggleExpanded = (salleName: string) => {
    setExpandedSalles((prev) => ({
      ...prev,
      [salleName]: !prev[salleName],
    }));
  };

  const toggleAddForm = () => {
    setShowAddForm(!showAddForm);
    setNewSalleName("");
  };

  const toggleInfoForm = (salleName: string) => {
    if (showInfoForm === salleName) {
      setShowInfoForm("");
    } else {
      setShowInfoForm(salleName);
    }
  };

  return {
    expandedSalles,
    showAddForm,
    showInfoForm,
    newSalleName,
    setNewSalleName,
    currentSalles,
    addSalle,
    deleteSalle,
    updateSalleDescription,
    toggleExpanded,
    toggleAddForm,
    toggleInfoForm,
    findSalleIndex,
  };
};
