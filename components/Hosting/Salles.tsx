"use client";

import { FieldErrors, UseFormSetValue, UseFormWatch } from "react-hook-form";
import {
  Trash2,
  ChevronDown,
  ChevronUp,
  Edit,
  Check,
  Info,
} from "lucide-react";
import { HostingFormData } from "@/types/hosting";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { useSalles } from "@/hooks/hosting/useSalles";
import { useState } from "react";
import Image from "next/image";

interface SallesProps {
  errors: FieldErrors<HostingFormData>;
  setValue: UseFormSetValue<HostingFormData>;
  watch: UseFormWatch<HostingFormData>;
}

const Salles = ({ errors, setValue, watch }: SallesProps) => {
  const {
    expandedSalles,
    showAddForm,
    showInfoForm,
    newSalleName,
    setNewSalleName,
    currentSalles,
    addSalle,
    deleteSalle,
    updateSalleDescription,
    toggleExpanded,
    toggleAddForm,
    toggleInfoForm,
    findSalleIndex,
  } = useSalles(setValue, watch);

  const [editingSalle, setEditingSalle] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [salleDescriptions, setSalleDescriptions] = useState<
    Record<string, string>
  >({});

  const getSalleError = (salleName: string) => {
    const salles = watch("salles") || [];
    const salleIndex = salles.findIndex((salle) => salle.name === salleName);
    return errors.salles?.[salleIndex]?.name?.message;
  };

  const handleAddSalle = () => {
    const success = addSalle();
    if (!success && newSalleName.trim()) {
      const existingIndex = findSalleIndex(newSalleName.trim());
      if (existingIndex !== -1) {
        // L'erreur sera affichée par la validation Zod
      }
    }
  };

  const startEditing = (salle: any) => {
    setEditingSalle(salle.name);
    setEditingName(salle.name);
  };

  const saveEditing = () => {
    if (!editingSalle) return;

    const salles = watch("salles") || [];
    const updatedSalles = salles.map((salle) =>
      salle.name === editingSalle
        ? {
            ...salle,
            name: editingName.trim(),
          }
        : salle
    );
    setValue("salles", updatedSalles);
    setEditingSalle(null);
  };

  const cancelEditing = () => {
    setEditingSalle(null);
    setEditingName("");
  };

  const handleToggleInfoForm = (salleName: string) => {
    if (showInfoForm === salleName) {
      toggleInfoForm(salleName);
      setSalleDescriptions((prev) => ({
        ...prev,
        [salleName]: "",
      }));
    } else {
      const salles = watch("salles") || [];
      const salle = salles.find((s) => s.name === salleName);

      toggleInfoForm(salleName);
      setSalleDescriptions((prev) => ({
        ...prev,
        [salleName]: salle?.description || "",
      }));
    }
  };

  const handleUpdateSalleDescription = (salleName: string) => {
    const description = salleDescriptions[salleName] || "";
    updateSalleDescription(salleName, description);

    setSalleDescriptions((prev) => ({
      ...prev,
      [salleName]: "",
    }));
    toggleInfoForm(salleName);
  };

  return (
    <div className="w-1/2">
      <BlockTitle
        title="Salles"
        icon={<span className="text-lg">🏛️</span>}
        color="#C7B198"
        defaultFolded={false}
        rightElementOutside={
          <div className="flex ml-4 items-center gap-4">
            <LabelBlock
              label="Nombre"
              className={{
                label: "bg-secondary after:bg-secondary",
              }}
            >
              <Input
                type="number"
                value={currentSalles.length.toString()}
                readOnly
                className="w-20 p-2 text-center bg-gray-100"
              />
            </LabelBlock>

            <Image
              onClick={toggleAddForm}
              src="/svgs/icons/plus.svg"
              alt="Ajouter une salle"
              width={40}
              height={40}
            />
          </div>
        }
      >
        <div className="w-full">
          {currentSalles.length > 0 && (
            <div className="space-y-2">
              {/* First salle always visible */}
              <div className="bg-gray-50 p-3 rounded-lg">
                {editingSalle === currentSalles[0].name ? (
                  <div className="space-y-3">
                    <Input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded"
                      placeholder="Nom de la salle"
                    />

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={saveEditing}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Sauvegarder
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={cancelEditing}
                      >
                        Annuler
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">
                        {currentSalles[0].name}
                      </span>
                      {currentSalles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => toggleExpanded("salles")}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          {expandedSalles["salles"] ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="transparent"
                        size="sm"
                        onClick={() => startEditing(currentSalles[0])}
                        className="text-blue-800 hover:bg-blue-600 p-2"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="transparent"
                        size="sm"
                        onClick={() =>
                          handleToggleInfoForm(currentSalles[0].name)
                        }
                        className="text-yellow-800 hover:bg-yellow-600 p-2"
                      >
                        <Info className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="transparent"
                        size="sm"
                        onClick={() => deleteSalle(currentSalles[0].name)}
                        className="bg-red-500 text-white hover:bg-red-600 p-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Expanded salles */}
              {expandedSalles["salles"] &&
                currentSalles.slice(1).map((salle) => (
                  <div
                    key={salle.name}
                    className="bg-gray-50 p-3 rounded-lg ml-4"
                  >
                    {editingSalle === salle.name ? (
                      <div className="space-y-3">
                        <Input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded"
                          placeholder="Nom de la salle"
                        />

                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={saveEditing}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Sauvegarder
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={cancelEditing}
                          >
                            Annuler
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{salle.name}</span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="transparent"
                            size="sm"
                            onClick={() => startEditing(salle)}
                            className="text-blue-800 hover:bg-blue-600 p-2"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="transparent"
                            size="sm"
                            onClick={() => handleToggleInfoForm(salle.name)}
                            className="text-yellow-800 hover:bg-yellow-600 p-2"
                          >
                            <Info className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="transparent"
                            size="sm"
                            onClick={() => deleteSalle(salle.name)}
                            className="bg-red-500 text-white hover:bg-red-600 p-2"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}

          {/* Add form */}
          {showAddForm && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex flex-col gap-3">
                <Input
                  type="text"
                  placeholder="Nom de la salle"
                  value={newSalleName}
                  onChange={(e) => setNewSalleName(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded"
                />

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAddSalle}
                  >
                    Valider
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={toggleAddForm}
                  >
                    Annuler
                  </Button>
                </div>
                {newSalleName && getSalleError(newSalleName) && (
                  <span className="text-red-500 text-sm">
                    {getSalleError(newSalleName)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Info form */}
        {showInfoForm && (
          <div className="mt-4 p-4 bg-yellow-50 rounded-lg">
            <h4 className="font-medium mb-2">Informations - {showInfoForm}</h4>
            <div className="flex flex-col gap-2">
              <textarea
                placeholder="Description de la salle..."
                value={salleDescriptions[showInfoForm] || ""}
                onChange={(e) =>
                  setSalleDescriptions((prev) => ({
                    ...prev,
                    [showInfoForm]: e.target.value,
                  }))
                }
                className="w-full p-2 border border-gray-300 rounded resize-none"
                rows={3}
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleUpdateSalleDescription(showInfoForm)}
                >
                  Sauvegarder
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleToggleInfoForm(showInfoForm)}
                >
                  Annuler
                </Button>
              </div>
            </div>
          </div>
        )}
      </BlockTitle>
    </div>
  );
};

export default Salles;
