"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import { AgeTypeDisplay } from "@/components/AgeType";
import { ParamSettingLink } from "@/components/Links";

type PriceItem = {
  id?: string;
  roomTypeId?: string;
  subPeriodId?: string;
  ageTypeCombinationId?: string;
  ageTypeId: string;
  position?: number;
  count: number;
  purchasePrice: number;
  sellingPrice: number;
  ageType?: {
    id?: string;
    label: string;
    iconPath?: string;
    outsideParentRoom?: boolean;
  };
};

interface PricingFormProps {
  combinationId: string;
  prices: PriceItem[];
  isLoading: boolean;
  onUpdatePrice: (
    combinationId: string,
    index: number,
    field: "purchasePrice" | "sellingPrice",
    value: number
  ) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export default function PricingForm({
  combinationId,
  prices,
  isLoading,
  onUpdatePrice,
  onSubmit,
  onCancel,
}: PricingFormProps) {
  // Utiliser react-hook-form pour gérer le formulaire
  const { control, handleSubmit, reset } = useForm();

  // Réinitialiser le formulaire quand les données changent
  useEffect(() => {
    reset();
  }, [combinationId, prices, reset]);

  type GroupedPriceItem = PriceItem & { index: number };

  type GroupedPrices = Record<
    string,
    {
      label: string;
      iconPath?: string;
      outsideParentRoom?: boolean;
      items: GroupedPriceItem[];
    }
  >;

  // Pour grouper les ageTypes identiques et y associer leurs prix
  const groupedPrices: GroupedPrices = prices.reduce<GroupedPrices>(
    (acc, price, index) => {
      const ageTypeId = price.ageTypeId;
      const outsideParentRoom = price.ageType?.outsideParentRoom ?? false;

      if (!acc[ageTypeId]) {
        // Trouver le premier item avec cet ageTypeId pour récupérer les informations
        const ageTypeLabel = price.ageType?.label || "Type inconnu";
        const ageTypeIconPath = price.ageType?.iconPath;

        acc[ageTypeId] = {
          label: ageTypeLabel,
          iconPath: ageTypeIconPath,
          outsideParentRoom,
          items: [],
        };
      }

      // Ajouter l'item avec son index pour pouvoir le mettre à jour
      acc[ageTypeId].items.push({
        ...price,
        index,
      } as any);

      return acc;
    },
    {}
  );

  return (
    <div className="mt-4">
      <div className="border rounded-md overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Type client
                <ParamSettingLink className="self-end" />
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Prix achat (€)
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Prix vente (€)
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {Object.entries(groupedPrices).map(([ageTypeId, group]) =>
              group.items.map((price, idx) => (
                <tr key={`${ageTypeId}-${idx}`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="flex items-center">
                        <AgeTypeDisplay
                          iconPath={group.iconPath}
                          label={group.label}
                          outsideParentRoom={group.outsideParentRoom}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Controller
                      name={`purchase-${price.index}`}
                      control={control}
                      defaultValue={price.purchasePrice || 0}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={price.purchasePrice || 0}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value);
                            field.onChange(value);
                            onUpdatePrice(
                              combinationId,
                              price.index,
                              "purchasePrice",
                              value || 0
                            );
                          }}
                          disabled={isLoading}
                          className="w-full"
                        />
                      )}
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Controller
                      name={`selling-${price.index}`}
                      control={control}
                      defaultValue={price.sellingPrice || 0}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={price.sellingPrice || 0}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value);
                            field.onChange(value);
                            onUpdatePrice(
                              combinationId,
                              price.index,
                              "sellingPrice",
                              value || 0
                            );
                          }}
                          disabled={isLoading}
                          className="w-full"
                        />
                      )}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end gap-3 mt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Annuler
        </Button>
        <Button onClick={handleSubmit(onSubmit)} disabled={isLoading}>
          Enregistrer
        </Button>
      </div>
    </div>
  );
}
