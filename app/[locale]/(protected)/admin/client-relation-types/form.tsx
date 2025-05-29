"use client";

import { useState } from "react";
import Input from "@/components/Form/Input";
import { Trash2, Plus } from "lucide-react";
import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";

interface ClientRelationType {
  id: string;
  label: string;
  value: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ClientRelationTypesFormProps {
  initialRelationTypes: ClientRelationType[];
  organizationId: string;
}

const ClientRelationTypesForm = ({
  initialRelationTypes,
  organizationId,
}: ClientRelationTypesFormProps) => {
  const [relationTypes, setRelationTypes] =
    useState<ClientRelationType[]>(initialRelationTypes);
  const [newType, setNewType] = useState({ label: "", value: "" });
  const [isLoading, setIsLoading] = useState(false);

  const handleAddType = async () => {
    if (!newType.label.trim() || !newType.value.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/admin/client-relation-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newType.label.trim(),
          value: newType.value.trim().toLowerCase(),
          organizationId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Erreur lors de la création");
      }

      const createdType = await response.json();
      setRelationTypes([...relationTypes, createdType]);
      setNewType({ label: "", value: "" });
      toast({
        title: "Succès",
        description: "Type de relation ajouté avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de l'ajout",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateType = async (
    id: string,
    data: Partial<ClientRelationType>
  ) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/admin/client-relation-types/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Erreur lors de la mise à jour");
      }

      const updatedType = await response.json();
      setRelationTypes(
        relationTypes.map((type) => (type.id === id ? updatedType : type))
      );
      toast({
        title: "Succès",
        description: "Type de relation mis à jour avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de la mise à jour",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteType = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce type de relation ?")) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/admin/client-relation-types/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Erreur lors de la suppression");
      }

      setRelationTypes(relationTypes.filter((type) => type.id !== id));
      toast({
        title: "Succès",
        description: "Type de relation supprimé avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de la suppression",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateValueFromLabel = (label: string) => {
    return label
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  };

  const handleLabelChange = (label: string) => {
    setNewType({
      label,
      value: generateValueFromLabel(label),
    });
  };

  return (
    <div className="space-y-6">
      <div className="border border-gray-200 rounded-lg bg-white shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Ajouter un nouveau type de relation
          </h3>
        </div>
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="label"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Libellé
              </label>
              <Input
                id="label"
                type="text"
                value={newType.label}
                onChange={(e) => handleLabelChange(e.target.value)}
                placeholder="Ex: Famille"
                disabled={isLoading}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label
                htmlFor="value"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Valeur
              </label>
              <Input
                id="value"
                type="text"
                value={newType.value}
                onChange={(e) =>
                  setNewType({ ...newType, value: e.target.value })
                }
                placeholder="Ex: famille"
                disabled={isLoading}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleAddType}
                disabled={
                  isLoading || !newType.label.trim() || !newType.value.trim()
                }
                className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Ajouter
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="border border-gray-200 rounded-lg bg-white shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">
            Types de relation existants ({relationTypes.length})
          </h3>
        </div>
        <div className="px-6 py-4">
          {relationTypes.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              Aucun type de relation configuré. Ajoutez-en un ci-dessus.
            </p>
          ) : (
            <div className="space-y-3">
              {relationTypes.map((type) => (
                <div
                  key={type.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg bg-gray-50"
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="font-medium">{type.label}</div>
                      <div className="text-sm text-gray-500">
                        Valeur: {type.value}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteType(type.id)}
                      disabled={isLoading}
                      className="px-3 py-1 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientRelationTypesForm;
