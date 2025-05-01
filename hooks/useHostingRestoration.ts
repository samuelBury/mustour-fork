import { halfBoardVariants } from "@/app/constants/hosting";

import { baseMealOptions } from "@/app/constants/hosting";
import {
  RestorationFormData,
  SubmittedRestorationData,
} from "@/types/hostingRestoration";
import { AgeType } from "@prisma/client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

export const useHostingRestoration = ({
  defaultData,
  ageTypes,
}: {
  defaultData: RestorationFormData;
  ageTypes: AgeType[];
}) => {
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
    console.log(values);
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

  return {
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
    setValue,
    getValues,
    formState,
    register,
    watch,
    errors,
    watchData,
  };
};
