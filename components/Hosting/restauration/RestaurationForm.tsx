import React from "react";
import { FormProvider } from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import Button from "@/components/Button";
import { Edit3 } from "lucide-react";
import { AgeType } from "@prisma/client";
import { AgeTypeDisplay } from "@/components/AgeType";
import { baseMealOptions, halfBoardVariants } from "@/app/constants/hosting";
import { useHostingRestoration } from "@/hooks/useHostingRestoration";

type Props = {
  ageTypes: AgeType[];
  periodId?: string;
  subPeriodId?: string;
};

export function RestorationForm({ ageTypes, periodId, subPeriodId }: Props) {
  const {
    columns,
    selectedMeal,
    isEditing,
    summary,
    methods,
    addMeal,
    removeMeal,
    onSave,
    setIsEditing,
    setSelectedMeal,
    register,
    errors,
    watchData,
    watchHalfBoardVariant,
    isLoading,
    isSaving,
    mealTypes,
  } = useHostingRestoration({ ageTypes, periodId, subPeriodId });

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        Chargement des données de restauration...
      </div>
    );
  }

  const allMealOptions = [
    ...baseMealOptions,
    ...(mealTypes
      ?.filter(
        (type) => !baseMealOptions.some((option) => option.value === type.name)
      )
      .map((type) => ({
        value: type.name,
        label: type.name,
      })) || []),
  ];

  return (
    <FormProvider {...methods}>
      {isEditing ? (
        <div className="w-full mx-auto my-6 px-6 font-sans leading-relaxed">
          <div className="flex items-center mb-4 gap-2">
            <Select
              options={[
                { value: "", label: "Sélectionnez un repas..." },
                ...allMealOptions.filter((o) => !columns.includes(o.value)),
              ]}
              value={selectedMeal}
              onChange={(e) => setSelectedMeal(e.target.value)}
              className="px-3 py-2"
            />
            <Button onClick={addMeal}>Ajouter</Button>
          </div>

          {columns.includes("halfboard") && (
            <div className="mb-4">
              <Select
                options={[
                  { value: "", label: "Sélectionnez une variante..." },
                  ...halfBoardVariants,
                ]}
                {...register("halfBoardVariant")}
                className="px-3 py-2"
              />
            </div>
          )}

          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed">
              <thead className="bg-primary-950">
                <tr className="h-12">
                  <th className="text-white font-semibold text-sm tracking-wide px-4 text-left align-middle border border-white">
                    Âge
                  </th>
                  {columns.map((key) => (
                    <th
                      key={key}
                      className="text-white font-semibold text-sm tracking-wide px-4 text-left align-middle border border-white"
                    >
                      <div className="flex justify-between items-center">
                        <span>
                          {allMealOptions.find((o) => o.value === key)?.label ||
                            key}
                        </span>
                        <button
                          onClick={() => removeMeal(key)}
                          className="text-white hover:opacity-80"
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ageTypes.map((a) => (
                  <tr key={a.id} className="bg-[#F9F5F2]">
                    <td className="px-4 py-3 align-middle font-semibold border border-white">
                      <AgeTypeDisplay
                        iconClass={a.iconClass}
                        label={a.label}
                        outsideParentRoom={a.outsideParentRoom}
                      />
                    </td>
                    {columns.map((key) => {
                      const item = watchData[a.id]?.[key];
                      return (
                        <td
                          key={key}
                          className="px-4 py-3 align-top border border-white"
                        >
                          <label className="block mb-2">
                            <Input
                              type="checkbox"
                              {...register(`data.${a.id}.${key}.included`)}
                              className="mr-2"
                            />
                            <span className="text-black font-normal text-base">
                              incl.
                            </span>
                          </label>
                          {!item?.included && (
                            <div className="flex flex-wrap gap-2">
                              <Input
                                type="number"
                                step="0.01"
                                {...register(
                                  `data.${a.id}.${key}.buyingPrice`,
                                  {
                                    valueAsNumber: true,
                                  }
                                )}
                                placeholder="Achat €"
                                className="px-3 py-2 min-w-[130px] flex-1"
                              />
                              <Input
                                type="number"
                                step="0.01"
                                {...register(
                                  `data.${a.id}.${key}.sellingPrice`,
                                  {
                                    valueAsNumber: true,
                                  }
                                )}
                                placeholder="Vente €"
                                className="px-3 py-2 min-w-[130px] flex-1"
                              />
                            </div>
                          )}
                          {errors.data?.[a.id]?.[key]?.buyingPrice && (
                            <p className="text-red-600 text-sm mt-1">
                              {
                                (errors.data[a.id][key] as any).buyingPrice
                                  .message
                              }
                            </p>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex gap-2 justify-end mt-4">
            <Button variant="secondary" onClick={() => setIsEditing(false)}>
              Annuler
            </Button>
            <Button
              disabled={isSaving}
              onClick={methods.handleSubmit(onSave)}
              className="bg-primary-950 text-white"
            >
              Enregistrer
            </Button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-screen-xl mx-auto my-6 px-6 font-sans leading-relaxed flex justify-between items-center bg-white rounded-lg shadow p-4">
          <div className="flex-1 overflow-x-auto text-base font-normal leading-relaxed">
            <div className="flex flex-col gap-1">
              <p>{summary || "Configuration de la restauration"}</p>
              {watchHalfBoardVariant && (
                <p className="text-sm text-gray-600">
                  Demi-pension:{" "}
                  <span className="font-medium">
                    {
                      halfBoardVariants.find(
                        (o) => o.value === watchHalfBoardVariant
                      )?.label
                    }
                  </span>
                </p>
              )}
            </div>
          </div>
          <Button
            variant="secondary"
            onClick={() => setIsEditing(true)}
            title="Modifier"
          >
            <Edit3 />
          </Button>
        </div>
      )}
    </FormProvider>
  );
}
