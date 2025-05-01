import React, { useEffect, useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import Button from "@/components/Button";
import { Edit3 } from "lucide-react";
import { AgeType } from "@prisma/client";
import { AgeTypeDisplay } from "@/components/AgeType";

const baseMealOptions = [
  { value: "breakfast", label: "Petit-déjeuner" },
  { value: "halfboard", label: "Demi-pension" },
  { value: "fullboard", label: "Pension complète" },
  { value: "allinclusive", label: "All inclusive" },
  { value: "custom", label: "Repas spécial..." },
];

const halfBoardVariants = [
  { value: "breakfast-lunch", label: "Petit-déjeuner + Déjeuner" },
  { value: "lunch-dinner", label: "Déjeuner + Dîner" },
  { value: "breakfast-dinner", label: "Petit-déjeuner + Dîner" },
];

export type MealData = {
  included: boolean;
  buyingPrice: string;
  sellingPrice: string;
};

export type SubmittedRestorationData = {
  [ageTypeId: string]: {
    [mealKey: string]: MealData;
  };
};

export type RestorationFormData = {
  data: SubmittedRestorationData;
  halfBoardVariant?: string;
};

type Props = {
  ageTypes: AgeType[];
  defaultData?: RestorationFormData;
};

export function RestorationForm({ ageTypes, defaultData }: Props) {
  const initialColumns = defaultData?.data
    ? Array.from(
        new Set(
          Object.values(defaultData.data).flatMap((meals) => Object.keys(meals))
        )
      )
    : ["breakfast"];

  const [columns, setColumns] = useState<string[]>(initialColumns);
  const [selectedMeal, setSelectedMeal] = useState<string>("");
  const [isEditing, setIsEditing] = useState(true);
  const [summary, setSummary] = useState<string>("");

  const methods = useForm<RestorationFormData>({
    defaultValues: defaultData || {
      data: ageTypes.reduce((acc, a) => {
        acc[a.id] = {
          breakfast: { included: false, buyingPrice: "", sellingPrice: "" },
        };
        return acc;
      }, {} as SubmittedRestorationData),
      halfBoardVariant: "",
    },
  });

  const { register, handleSubmit, watch, setValue, getValues, formState } =
    methods;
  const { errors } = formState;
  const watchData = watch("data");

  useEffect(() => {
    ageTypes.forEach((a) => {
      columns.forEach((key) => {
        const current = getValues(`data.${a.id}.${key}`);
        if (!current) {
          setValue(`data.${a.id}.${key}`, {
            included: false,
            buyingPrice: "",
            sellingPrice: "",
          });
        }
      });
    });
  }, [columns, ageTypes]);

  const addMeal = () => {
    if (!selectedMeal) return;
    let key = selectedMeal;
    if (key === "custom") {
      const custom = prompt("Nom du repas personnalisé ?");
      if (!custom) return;
      key = custom;
    }
    if (!columns.includes(key)) {
      setColumns([...columns, key]);
    }
    setSelectedMeal("");
  };

  const removeMeal = (key: string) => {
    setColumns(columns.filter((c) => c !== key));
    ageTypes.forEach((a) => {
      const cur = getValues(`data.${a.id}`);
      const { [key]: _, ...rest } = cur;
      setValue(`data.${a.id}`, rest);
    });
  };

  const onSave = (values: RestorationFormData) => {
    const parts: string[] = [];
    ageTypes.forEach((a) => {
      const meals = values.data[a.id] || {};
      columns.forEach((key) => {
        const m = meals[key];
        const label =
          baseMealOptions.find((o) => o.value === key)?.label || key;
        if (m?.included) parts.push(`${a.label} - ${label} (incl.)`);
        else
          parts.push(
            `${a.label} - ${label} : Achat ${m?.buyingPrice || 0}€ • Vente ${
              m?.sellingPrice || 0
            }€`
          );
      });
    });
    if (columns.includes("halfboard") && values.halfBoardVariant) {
      const v = halfBoardVariants.find(
        (v) => v.value === values.halfBoardVariant
      )?.label;
      if (v) parts.push(`Demi-pension : ${v}`);
    }
    setSummary(parts.join(" • "));
    setIsEditing(false);
  };

  return (
    <FormProvider {...methods}>
      {isEditing ? (
        <div className="w-full mx-auto my-6 px-6 font-sans leading-relaxed">
          <div className="flex items-center mb-4 gap-2">
            <Select
              options={[
                { value: "", label: "Sélectionnez un repas..." },
                ...baseMealOptions.filter((o) => !columns.includes(o.value)),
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
                          {baseMealOptions.find((o) => o.value === key)
                            ?.label || key}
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
                            <input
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
                                {...register(`data.${a.id}.${key}.buyingPrice`)}
                                placeholder="Achat €"
                                className="px-3 py-2 min-w-[130px] flex-1"
                              />
                              <Input
                                type="number"
                                step="0.01"
                                {...register(
                                  `data.${a.id}.${key}.sellingPrice`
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

          <div className="text-right mt-4">
            <Button onClick={handleSubmit(onSave)}>Enregistrer</Button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-screen-xl mx-auto my-6 px-6 font-sans leading-relaxed flex justify-between items-center bg-white rounded-lg shadow">
          <div className="flex-1 overflow-x-auto text-base font-normal leading-relaxed">
            {summary}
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
