import { Plane, Bus, Hotel, ForkKnife, Activity, Plus } from "lucide-react";
import { OrganigrammeSection } from "@/types/trip";

export interface ProductCategory {
  id: OrganigrammeSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  options: { value: string; label: string }[];
}

export const useProductCategories = () => {
  const categories: ProductCategory[] = [
    {
      id: "transport",
      label: "Transports",
      icon: Plane,
      options: [
        { value: "flight", label: "Vol" },
        { value: "autocar", label: "Autocar" },
      ],
    },
    {
      id: "transfert",
      label: "Transfert",
      icon: Bus,
      options: [{ value: "autocar", label: "Autocar" }],
    },
    {
      id: "hebergement",
      label: "Hébergement",
      icon: Hotel,
      options: [{ value: "hotel", label: "Hotel" }],
    },
    {
      id: "restaurations",
      label: "Restauration",
      icon: ForkKnife,
      options: [
        { value: "standard", label: "Standard" },
        { value: "premium", label: "Premium" },
      ],
    },
    {
      id: "activites",
      label: "Activités",
      icon: Activity,
      options: [
        { value: "visite", label: "Visite" },
        { value: "shopping", label: "Shopping" },
        { value: "sport", label: "Sport" },
      ],
    },
    {
      id: "other",
      label: "Autres",
      icon: Plus,
      options: [{ value: "excursion", label: "Excursion" }],
    },
  ];

  const getIconForSection = (section: OrganigrammeSection) => {
    const category = categories.find((cat) => cat.id === section);
    return category?.icon || Plus;
  };

  const getOptionsForSection = (section: OrganigrammeSection) => {
    const category = categories.find((cat) => cat.id === section);
    return category?.options || [];
  };

  const getLabelForSection = (section: OrganigrammeSection) => {
    const category = categories.find((cat) => cat.id === section);
    return category?.label || "";
  };

  return {
    categories,
    getIconForSection,
    getOptionsForSection,
    getLabelForSection,
  };
};