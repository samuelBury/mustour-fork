"use client";

import { useState } from "react";
import { toast } from "@/components/ui/use-toast";
import { AgeTypeFormData } from "@/types/age-types";
import {
  getAgeTypes,
  toggleAgeTypeStatus,
  deleteAgeType,
} from "@/actions/age-types";
import useSWR from "swr";
import AgeTypeForm from "./components/AgeTypeForm";
import AgeTypesList from "./components/AgeTypesList";
import Link from "next/link";
import { AgeType } from "@prisma/client";

export default function AgeTypesPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAgeType, setEditingAgeType] = useState<AgeTypeFormData | null>(
    null
  );

  const { data, error, mutate } = useSWR("age-types", getAgeTypes);

  const handleEditAgeType = (ageType: AgeType) => {
    setEditingAgeType(ageType);
    setIsFormOpen(true);
  };

  const handleNewAgeType = () => {
    setEditingAgeType(null);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingAgeType(null);
  };

  const handleFormSuccess = () => {
    setIsFormOpen(false);
    setEditingAgeType(null);
    mutate();
    toast({
      title: "Opération réussie!",
      description: "Le type d'âge a été créé avec succès",
    });
  };
  const handleToggleStatus = async (id: string, isActive: boolean) => {
    const result = await toggleAgeTypeStatus(id, !isActive);

    if (result.success) {
      mutate();
    }
  };

  // TODO: verify associated hosting and flight before deleting and add a confirmation dialog
  const handleDeleteAgeType = async (id: string) => {
    if (window.confirm("Voulez-vous vraiment supprimer ce type d'âge ?")) {
      const result = await deleteAgeType(id);

      if (result.success) {
        mutate();
      } else {
        toast({
          title: "Erreur",
          description: result.error,
          variant: "destructive",
        });
      }
    }
  };

  if (error) {
    return (
      <div className="p-4 text-red-500">
        Erreur lors du chargement des données
      </div>
    );
  }

  return (
    <div className="p-6 mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-8">
          <h1 className="text-2xl font-semibold">Gestion des Types d'Âge</h1>
          <Link
            href="/admin/age-types/associations/hosting"
            className="text-teal-600 hover:text-teal-800 underline text-sm"
          >
            Associer aux hébergements
          </Link>
          <Link
            href="/admin/age-types/associations/flight"
            className="text-teal-600 hover:text-teal-800 underline text-sm"
          >
            Associer aux vols
          </Link>
        </div>
        <button
          onClick={handleNewAgeType}
          className="bg-teal-700 text-white px-4 py-2 rounded-md hover:bg-teal-800 transition-colors"
        >
          Nouveau Type d'Âge
        </button>
      </div>

      {isFormOpen && (
        <div className="mb-8">
          <AgeTypeForm
            initialData={editingAgeType}
            onClose={handleFormClose}
            onSuccess={handleFormSuccess}
          />
        </div>
      )}

      <AgeTypesList
        onDelete={handleDeleteAgeType}
        ageTypes={data?.success ? data.data : []}
        isLoading={!data}
        onEdit={handleEditAgeType}
        onToggleStatus={handleToggleStatus}
      />
    </div>
  );
}
