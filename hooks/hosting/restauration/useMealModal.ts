import { useState } from "react";
import { toast } from "@/components/ui/use-toast";

export function useMealModal() {
  const [showMealModal, setShowMealModal] = useState(false);
  const [customMealName, setCustomMealName] = useState("");

  const openMealModal = () => setShowMealModal(true);
  
  const closeMealModal = () => {
    setShowMealModal(false);
    setCustomMealName("");
  };

  const validateCustomMealName = () => {
    if (!customMealName || !customMealName.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer un nom de repas",
        variant: "destructive",
      });
      return null;
    }

    const mealKey = customMealName.toLowerCase().replace(/\s+/g, "-");
    const mealLabel = customMealName.trim();

    return { mealKey, mealLabel };
  };

  return {
    showMealModal,
    customMealName,
    setCustomMealName,
    openMealModal,
    closeMealModal,
    validateCustomMealName,
  };
}