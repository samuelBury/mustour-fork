import React from "react";
import { FormProvider } from "react-hook-form";
import Input from "@/components/Form/Input";
import Select from "@/components/Form/Select";
import Button from "@/components/Button";
import { Edit3, Trash2 } from "lucide-react";
import { AgeTypeDisplay } from "@/components/AgeType";
import { Modal } from "@/components/ui/Modal";
import { useHostingRestoration } from "@/hooks/hosting/useHostingRestoration";
import { MEAL_OPTIONS } from "@/types/restoration";
import { AgeType } from "@/types";
import { ParamSettingLink } from "@/components/Links";

type Props = {
  ageTypes: AgeType[];
  periodId?: string;
  subPeriodId?: string;
};

const mealLabels: Record<string, string> = {
  "petit-dejeuner": "Petit-déjeuner",
  dejeuner: "Déjeuner",
  diner: "Dîner",
  all: "All",
};

export function RestorationForm({ ageTypes, periodId, subPeriodId }: Props) {
  const {
    restorationLines,
    selectedMealOption,
    currentEditingType,
    currentMeals,
    customMealNames,
    ageTypeTotals,
    isEditing,
    methods,
    register,
    isSaving,
    showMealModal,
    customMealName,
    getUsedMealTypes,
    selectRestorationTypeForEdit,
    editExistingLine,
    removeCurrentMeal,
    addCustomMeal,
    getAvailableStandardMeals,
    handleStandardMealSelection,
    handleCustomMealSubmit,
    closeMealModal,
    setCustomMealName,
    validateCurrentEdit,
    removeRestorationLine,
    cancelCurrentEdit,
    onSave,
    setIsEditing,
    setSelectedMealOption,
    isLoading,
  } = useHostingRestoration({ ageTypes, periodId, subPeriodId });

  if (isLoading) {
    return <div className="p-6 text-center">Chargement...</div>;
  }

  // Fonction pour obtenir le label d'un repas
  const getMealLabel = (meal: string) => {
    return customMealNames[meal] || mealLabels[meal] || meal;
  };

  // Filtrer les options pour éviter les doublons
  const usedMealTypes = getUsedMealTypes();
  const availableOptions = Object.values(MEAL_OPTIONS).filter(
    (option) => !usedMealTypes.includes(option.value)
  );

  const mealOptionsForSelect = [
    { value: "", label: "Sélectionnez un type de repas..." },
    ...availableOptions.map((option) => ({
      value: option.value,
      label: option.label,
    })),
  ];

  // Calculer les totaux d'une ligne
  const getLineTotal = (line: any) => {
    let buying = 0;
    let selling = 0;
    Object.values(line.meals).forEach((ageTypeData: any) => {
      Object.values(ageTypeData).forEach((mealData: any) => {
        buying += mealData.buyingPrice || 0;
        selling += mealData.sellingPrice || 0;
      });
    });
    return { buying, selling };
  };

  const summary =
    restorationLines.length === 0
      ? "Aucune configuration de restauration"
      : `${restorationLines.length} type(s) de restauration configurés`;

  return (
    <FormProvider {...methods}>
      {isEditing ? (
        <div className="w-full mx-auto my-6 px-6">
          {/* Sélecteur */}
          <div className="mb-6 flex items-center gap-2">
            <Select
              options={mealOptionsForSelect}
              value={selectedMealOption}
              onChange={(e) => setSelectedMealOption(e.target.value)}
              className="px-3 py-2 min-w-[250px]"
            />
            <Button onClick={selectRestorationTypeForEdit}>
              {currentEditingType ? "Modifier" : "Ajouter"}
            </Button>
            {currentEditingType && (
              <Button variant="secondary" onClick={cancelCurrentEdit}>
                Annuler
              </Button>
            )}
          </div>

          {/* Tableau d'édition */}
          {currentEditingType && currentMeals.length > 0 && (
            <div className="mb-6 border rounded-lg p-4 bg-blue-50">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-blue-800">
                  Configuration :{" "}
                  {availableOptions.find(
                    (opt) => opt.value === selectedMealOption
                  )?.label || currentMeals[0]}
                </h3>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={addCustomMeal}
                  className="bg-blue-100 text-blue-800 hover:bg-blue-200"
                >
                  + Ajouter un repas
                </Button>
              </div>

              <table className="w-full border-collapse mb-4">
                <thead className="bg-blue-600">
                  <tr>
                    <th className="text-white flex items-center gap-2 font-semibold px-4 py-3 text-left border border-white">
                      Type de personne
                      <ParamSettingLink className="self-end" />
                    </th>
                    {currentMeals.map((meal) => (
                      <th
                        key={meal}
                        className="text-white font-semibold px-4 py-3 text-center border border-white min-w-[200px]"
                      >
                        <div className="flex justify-between items-center">
                          <span>{getMealLabel(meal)}</span>
                          <button
                            onClick={() => removeCurrentMeal(meal)}
                            className="text-white hover:opacity-80 ml-2"
                            title="Supprimer ce repas"
                          >
                            ✕
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ageTypes.map((ageType) => (
                    <tr key={ageType.id} className="bg-blue-50">
                      <td className="px-4 py-3 font-semibold border border-white">
                        <AgeTypeDisplay
                          iconPath={ageType.iconPath}
                          label={ageType.label}
                          outsideParentRoom={ageType.outsideParentRoom}
                        />
                        <div className="text-xs text-gray-600 mt-1">
                          Total:{" "}
                          {ageTypeTotals[ageType.id]?.buying.toFixed(2) ||
                            "0.00"}
                          € /{" "}
                          {ageTypeTotals[ageType.id]?.selling.toFixed(2) ||
                            "0.00"}
                          €
                        </div>
                      </td>
                      {currentMeals.map((meal) => (
                        <td
                          key={meal}
                          className="px-2 py-3 border border-white"
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex gap-4 items-center">
                              <label className="text-gray-700 font-medium ">
                                Achat
                              </label>
                              <Input
                                type="number"
                                step="0.01"
                                {...register(
                                  `tempData.${ageType.id}.${meal}.buyingPrice`,
                                  {
                                    valueAsNumber: true,
                                  }
                                )}
                                placeholder="0.00"
                                className="px-2 py-1 text-sm"
                              />
                            </div>
                            <div className="flex items-center gap-4">
                              <label className="text-red-600 font-medium ">
                                Vente
                              </label>
                              <Input
                                type="number"
                                step="0.01"
                                {...register(
                                  `tempData.${ageType.id}.${meal}.sellingPrice`,
                                  {
                                    valueAsNumber: true,
                                  }
                                )}
                                placeholder="0.00"
                                className="px-2 text-red-600 py-1 text-sm"
                              />
                            </div>
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totaux et validation */}
              <div className="flex justify-end items-center bg-blue-100 p-3 rounded">
                <Button
                  onClick={validateCurrentEdit}
                  className="bg-blue-600 text-white"
                >
                  Valider
                </Button>
              </div>
            </div>
          )}

          {/* Lignes validées */}
          {restorationLines.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4">Types configurés</h3>
              <div className="space-y-2">
                {restorationLines.map((line) => {
                  const totals = getLineTotal(line);
                  const mealNames = Object.keys(line.meals);

                  return (
                    <div
                      key={line.id}
                      className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-4"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-green-800">
                          {line.label}
                        </div>
                        <div className="text-sm text-gray-600 mt-1">
                          Repas:{" "}
                          {mealNames
                            .map((meal) => getMealLabel(meal))
                            .join(", ")}
                        </div>
                        <div className="text-sm text-gray-600">
                          Achat: {totals.buying.toFixed(2)}€ | Vente:{" "}
                          {totals.selling.toFixed(2)}€
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => editExistingLine(line.id)}
                        >
                          <Edit3 size={16} />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => removeRestorationLine(line.id)}
                          className="text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setIsEditing(false)}>
              Annuler
            </Button>
            <Button
              disabled={isSaving}
              onClick={onSave}
              className="bg-primary-950 text-white"
            >
              Enregistrer
            </Button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-screen-xl mx-auto my-6 px-6 flex justify-between items-center bg-white rounded-lg shadow p-4">
          <div className="flex-1">
            <div className="flex flex-col gap-1">
              <p>{summary}</p>
              {restorationLines.length > 0 && (
                <div className="text-sm text-gray-600">
                  <div className="flex flex-wrap gap-4">
                    {ageTypes.map((ageType) => (
                      <span key={ageType.id}>
                        {ageType.label}:{" "}
                        {ageTypeTotals[ageType.id]?.buying.toFixed(2) || "0.00"}
                        € /{" "}
                        {ageTypeTotals[ageType.id]?.selling.toFixed(2) ||
                          "0.00"}
                        €
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <Button variant="secondary" onClick={() => setIsEditing(true)}>
            <Edit3 />
          </Button>
        </div>
      )}

      <Modal
        isOpen={showMealModal}
        onClose={closeMealModal}
        title="Ajouter un repas"
        classNames={{
          content: "max-w-lg",
        }}
      >
        <div className="space-y-4">
          <div>
            <h4 className="font-medium mb-3">Repas disponibles</h4>
            <div className="space-y-2">
              {getAvailableStandardMeals().map((meal) => (
                <button
                  key={meal.key}
                  onClick={() =>
                    handleStandardMealSelection(meal.key, meal.label)
                  }
                  className="w-full text-left p-3 border rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors"
                >
                  <div className="font-medium">{meal.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium mb-3">Repas personnalisé</h4>
            <div className="space-y-3">
              <Input
                type="text"
                value={customMealName}
                onChange={(e) => setCustomMealName(e.target.value)}
                placeholder="Nom du repas personnalisé"
                className="w-full"
              />
              <Button
                onClick={handleCustomMealSubmit}
                disabled={!customMealName.trim()}
                className="w-full bg-blue-600 text-white"
              >
                Ajouter le repas personnalisé
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </FormProvider>
  );
}
