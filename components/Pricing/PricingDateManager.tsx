import React from "react";
import { Package, Building } from "lucide-react";
import PricingDateSelector from "./PricingDateSelector";
import type { UsePricingDatesReturn } from "@/hooks/usePricingDates";

interface PricingDateManagerProps {
  mode: "purchase" | "allotment";
  pricingDates: UsePricingDatesReturn;
}

/**
 * Composant simplifié pour gérer les dates de tarification
 * Utilise le hook usePricingDates pour centraliser la logique
 */
const PricingDateManager: React.FC<PricingDateManagerProps> = ({
  mode,
  pricingDates,
}) => {
  // Configuration UI selon le mode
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

      {/* Sélecteur de dates simplifié */}
      <PricingDateSelector
        dates={pricingDates.dates}
        activeDateId={pricingDates.activeDateId}
        mode={mode}
        onAddDate={pricingDates.addDate}
        onUpdateDate={pricingDates.updateDate}
        onDeleteDate={pricingDates.deleteDate}
        onSelectDate={pricingDates.selectDate}
        canDeleteDate={pricingDates.canDeleteDate}
      />
    </div>
  );
};

export default PricingDateManager;
