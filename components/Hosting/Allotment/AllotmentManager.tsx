import React from "react";
import { Plus } from "lucide-react";
import Button from "@/components/Button";
import AllotmentItem from "./AllotmentItem";
import { useAllotmentContext } from "@/contexts/AllotmentContext";

const AllotmentManager: React.FC = () => {
  const { allotments, isLoading, isSaving, handleAddAllotment, handleSave } =
    useAllotmentContext();

  console.log("allotments", JSON.stringify(allotments, null, 2));

  return (
    <div className="space-y-6">
      {isLoading ? (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <>
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Gestion des allotements</h3>
            <Button
              type="button"
              size="sm"
              onClick={handleAddAllotment}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Ajouter un allotement
            </Button>
          </div>

          <div className="space-y-4">
            {allotments.map((allotment, allotmentIndex) => (
              <AllotmentItem
                key={allotmentIndex}
                allotment={allotment}
                allotmentIndex={allotmentIndex}
              />
            ))}
          </div>

          {allotments.length > 0 && (
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="bg-green-600 hover:bg-green-700"
              >
                {isSaving ? "Sauvegarde..." : "Sauvegarder les allotements"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AllotmentManager;
