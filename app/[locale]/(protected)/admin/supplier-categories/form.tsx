"use client";

import Button from "@/components/Button";
import { toast } from "@/components/ui/use-toast";
import TagInput from "@/components/Form/TagInput";
import { useState, useRef } from "react";

interface SupplierCategoriesFormProps {
  initialCategories: string[];
}

const SupplierCategoriesForm = ({
  initialCategories,
}: SupplierCategoriesFormProps) => {
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [isLoading, setIsLoading] = useState(false);

  const initialCategoriesRef = useRef(initialCategories);

  const handleSave = async () => {
    setIsLoading(true);

    try {
      const response = await fetch("/api/admin/supplier-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Une erreur est survenue");
      }

      toast({
        title: "Succès",
        description: "Catégories fournisseurs enregistrées avec succès.",
      });

      initialCategoriesRef.current = [...categories];
    } catch (error) {
      console.error("Erreur lors de l'enregistrement:", error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer les catégories",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 p-6 border rounded-lg shadow-md">
      <h1 className="text-2xl font-bold">
        Gestion des catégories fournisseurs
      </h1>

      <div>
        <h2 className="text-lg font-semibold">Catégories</h2>
        <p className="text-sm text-gray-600 mb-2">
          Ajoutez les catégories disponibles pour classifier vos fournisseurs
        </p>
        <TagInput
          value={categories}
          onChange={setCategories}
          placeholder="Ex: Compagnie aérienne, Hôtel, Restaurant..."
        />
        <Button onClick={handleSave} className="mt-4" disabled={isLoading}>
          {isLoading ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
    </div>
  );
};

export default SupplierCategoriesForm;
