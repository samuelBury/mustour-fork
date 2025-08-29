import React from "react";
import { Package, Building } from "lucide-react";
import PricingDateSelector from "./PricingDateSelector";
import type { PricingDate } from "@/types/hostingPricing";

interface PricingDateManagerProps {
  pricingDates: PricingDate[];
  activeDateId: string | null;
  mode: "purchase" | "allotment";
  onAddDate: (date: Date) => void;
  onUpdateDate: (id: string, date: Date) => void;
  onDeleteDate: (id: string) => void;
  onSelectDate: (id: string) => void;
  onConfirmDelete?: (id: string) => Promise<boolean>;
}

/**
 * Composant générique pour gérer la liste des dates de tarification
 * Fonctionne pour les dates d'achat (PURCHASE) et d'allotement (ALLOTMENT)
 */
const PricingDateManager: React.FC<PricingDateManagerProps> = ({
  pricingDates,
  activeDateId,
  mode,
  onAddDate,
  onUpdateDate,
  onDeleteDate,
  onSelectDate,
  onConfirmDelete,
}) => {
  // Configuration selon le mode
  const config = {
    purchase: {
      icon: Package,
      title: "Tranches d'achat",
      description:
        "Sélectionnez ou créez une date d'achat pour définir les quantités et tarifs de cette tranche.",
    },
    allotment: {
      icon: Building,
      title: "Tranches d'allotement",
      description:
        "Sélectionnez ou créez une date d'allotement pour définir les quantités et tarifs de cette tranche.",
    },
  };

  const currentConfig = config[mode];
  const Icon = currentConfig.icon;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Header avec titre et description */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Icon className="w-5 h-5 text-gray-700" />
          <h3 className="text-lg font-semibold text-gray-900">
            {currentConfig.title}
          </h3>
        </div>
        <p className="text-sm text-gray-600">{currentConfig.description}</p>
      </div>

      {/* Sélecteur de dates */}
      <PricingDateSelector
        pricingDates={pricingDates}
        activeDateId={activeDateId}
        mode={mode}
        onAddDate={onAddDate}
        onUpdateDate={onUpdateDate}
        onDeleteDate={onDeleteDate}
        onSelectDate={onSelectDate}
        onConfirmDelete={onConfirmDelete}
      />
    </div>
  );
};

export default PricingDateManager;
