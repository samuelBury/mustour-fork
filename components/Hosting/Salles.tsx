"use client";

import { FieldErrors, UseFormSetValue, UseFormWatch } from "react-hook-form";
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Edit,
  Check,
} from "lucide-react";
import { HostingFormData } from "@/types/hosting";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { useSalles } from "@/hooks/useSalles";
import { useState } from "react";

interface SallesProps {
  errors: FieldErrors<HostingFormData>;
  setValue: UseFormSetValue<HostingFormData>;
  watch: UseFormWatch<HostingFormData>;
}

const Salles = ({ errors, setValue, watch }: SallesProps) => {
  const {
    expandedSalles,
    showAddForm,
    newSalleName,
    setNewSalleName,
    currentSalles,
    addSalle,
    deleteSalle,
    toggleExpanded,
    toggleAddForm,
    findSalleIndex,
  } = useSalles(setValue, watch);

  const [editingSalle, setEditingSalle] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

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

  return (
    <div className="w-1/2">
      <BlockTitle
        title="Salles"
        icon={<span className="text-lg">🏛️</span>}
        color="#C7B198"
        defaultFolded={false}
        rightElementOutside={
          <LabelBlock
            label="Nombre"
            className={{
              label: "bg-secondary after:bg-secondary ml-4",
            }}
          >
            <Input
              type="number"
              value={currentSalles.length.toString()}
              readOnly
              className="w-20 p-2 text-center bg-gray-100"
            />
          </LabelBlock>
        }
      >
        <div className="w-full">
          {currentSalles.length > 0 ? (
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
                        onClick={toggleAddForm}
                        className="bg-green-500 text-white hover:bg-green-600 p-2"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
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
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Aucune salle ajoutée</p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={toggleAddForm}
                className="mt-2"
              >
                <Plus className="w-4 h-4 mr-2" />
                Ajouter une salle
              </Button>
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
      </BlockTitle>
    </div>
  );
};

export default Salles;
