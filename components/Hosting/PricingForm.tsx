"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { iconMapping } from "@/app/fontawesome";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";

type PriceItem = {
  ageTypeId: string;
  count: number;
  purchasePrice: number;
  sellingPrice: number;
  ageType?: {
    label: string;
    iconClass?: string;
    outsideParentRoom?: boolean;
  };
  ageTypeLabel?: string;
  ageTypeIconClass?: string;
  ageTypeOutsideParentRoom?: boolean;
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

  // Pour grouper les ageTypes identiques et y associer leurs prix
  const groupedPrices = prices.reduce<
    Record<
      string,
      {
        label: string;
        iconClass?: string;
        outsideParentRoom?: boolean;
        items: PriceItem[];
      }
    >
  >((acc, price, index) => {
    const ageTypeId = price.ageTypeId;
    const outsideParentRoom =
      price.ageTypeOutsideParentRoom ||
      (price.ageType?.outsideParentRoom ?? false);

    if (!acc[ageTypeId]) {
      // Trouver le premier item avec cet ageTypeId pour récupérer les informations
      const ageTypeLabel =
        price.ageTypeLabel || price.ageType?.label || "Type inconnu";
      const ageTypeIconClass =
        price.ageTypeIconClass || price.ageType?.iconClass;

      acc[ageTypeId] = {
        label: ageTypeLabel,
        iconClass: ageTypeIconClass,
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
  }, {});

  console.log("groupedPrices", prices);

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
              group.items.map((price: any, idx) => (
                <tr key={`${ageTypeId}-${idx}`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="flex items-center">
                        {group.iconClass && (
                          <FontAwesomeIcon
                            icon={
                              iconMapping[group.iconClass] ||
                              iconMapping["fa-solid fa-child"]
                            }
                            className="mr-2 text-gray-700"
                          />
                        )}
                        <span className="font-medium">{group.label}</span>
                        {idx > 0 && (
                          <span className="ml-1 text-gray-500">
                            ({idx + 1})
                          </span>
                        )}
                      </div>
                      {group.outsideParentRoom && (
                        <span className="text-sm text-orange-600 mt-1">
                          En dehors de la chambre des parents
                        </span>
                      )}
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
