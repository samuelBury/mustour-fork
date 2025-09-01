import React, { useState, useCallback } from "react";
import { Calendar, Trash2, Plus, Edit2, Check, X } from "lucide-react";
import Button from "@/components/Button";
import Input from "@/components/Form/Input";
import { formatDate } from "@/utils/date";
import type { PricingDate } from "@/types/hostingPricing";

interface PricingDateSelectorProps {
  dates: PricingDate[];
  activeDateId: string | null;
  mode: 'purchase' | 'allotment';
  onAddDate: (date: Date) => void;
  onUpdateDate: (id: string, date: Date) => void;
  onDeleteDate: (id: string) => void;
  onSelectDate: (id: string) => void;
  canDeleteDate: (id: string) => boolean;
}

/**
 * Composant de présentation pour la sélection des dates
 * Toute la logique métier est gérée par le hook parent
 */
const PricingDateSelector: React.FC<PricingDateSelectorProps> = ({
  dates,
  activeDateId,
  mode,
  onAddDate,
  onUpdateDate,
  onDeleteDate,
  onSelectDate,
  canDeleteDate,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDate, setEditingDate] = useState("");

  // Configuration selon le mode
  const config = {
    purchase: {
      title: "Dates d'achat",
      addButtonLabel: "Ajouter une date",
      emptyMessage: "Aucune date d'achat définie",
      emptySubMessage: 'Cliquez sur "Ajouter une date" pour commencer',
      activeLabel: "Date active:",
      hasDataLabel: "(contient des données)",
      deleteMessage: "Cette date d'achat contient des données de tarification. Êtes-vous sûr de vouloir la supprimer avec toutes ses données ?",
    },
    allotment: {
      title: "Dates d'allotement",
      addButtonLabel: "Ajouter une date",
      emptyMessage: "Aucune date d'allotement définie",
      emptySubMessage: 'Cliquez sur "Ajouter une date" pour commencer',
      activeLabel: "Date active:",
      hasDataLabel: "(contient des données)",
      deleteMessage: "Cette date d'allotement contient des données de tarification. Êtes-vous sûr de vouloir la supprimer avec toutes ses données ?",
    },
  };

  const currentConfig = config[mode];

  const handleAddDate = useCallback(() => {
    if (newDate) {
      onAddDate(new Date(newDate));
      setNewDate("");
      setIsAdding(false);
    }
  }, [newDate, onAddDate]);

  const handleStartEdit = useCallback((id: string, currentDate: Date) => {
    setEditingId(id);
    setEditingDate(currentDate.toISOString().split("T")[0]);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (editingId && editingDate) {
      onUpdateDate(editingId, new Date(editingDate));
      setEditingId(null);
      setEditingDate("");
    }
  }, [editingId, editingDate, onUpdateDate]);

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingDate("");
  }, []);

  /**
   * Gère la suppression avec confirmation si nécessaire
   */
  const handleDelete = useCallback(
    (id: string) => {
      const date = dates.find((d) => d.id === id);
      if (date?.hasData) {
        // Demander confirmation si la date contient des données
        if (window.confirm(currentConfig.deleteMessage)) {
          onDeleteDate(id);
        }
      } else {
        // Suppression directe si pas de données
        onDeleteDate(id);
      }
    },
    [dates, onDeleteDate, currentConfig.deleteMessage]
  );

  const getTodayDateString = () => {
    return new Date().toISOString().split("T")[0];
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-600" />
          <h3 className="font-semibold text-gray-900">{currentConfig.title}</h3>
        </div>
        {!isAdding && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setIsAdding(true);
              setNewDate(getTodayDateString());
            }}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {currentConfig.addButtonLabel}
          </Button>
        )}
      </div>

      {dates.length === 0 && !isAdding && (
        <div className="text-center py-6 text-gray-500">
          <Calendar className="w-12 h-12 mx-auto mb-2 text-gray-300" />
          <p className="text-sm">{currentConfig.emptyMessage}</p>
          <p className="text-xs mt-1">
            {currentConfig.emptySubMessage}
          </p>
        </div>
      )}

      <div className="space-y-2">
        {dates.map((pricingDate) => (
          <div
            key={pricingDate.id}
            className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
              pricingDate.id === activeDateId
                ? "border-blue-500 bg-blue-50"
                : "border-gray-200 hover:border-gray-300 bg-white"
            }`}
          >
            {editingId === pricingDate.id ? (
              <div className="flex items-center gap-2 flex-1">
                <Input
                  type="date"
                  value={editingDate}
                  onChange={(e) => setEditingDate(e.target.value)}
                  className="px-3 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSaveEdit}
                  className="p-1"
                >
                  <Check className="w-4 h-4 text-green-600" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCancelEdit}
                  className="p-1"
                >
                  <X className="w-4 h-4 text-red-600" />
                </Button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onSelectDate(pricingDate.id)}
                  className="flex items-center gap-3 flex-1 text-left"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 ${
                      pricingDate.id === activeDateId
                        ? "border-blue-500 bg-blue-500"
                        : "border-gray-400"
                    }`}
                  >
                    {pricingDate.id === activeDateId && (
                      <div className="w-full h-full rounded-full bg-white scale-50"></div>
                    )}
                  </div>
                  <div>
                    <span
                      className={`font-medium ${
                        pricingDate.id === activeDateId
                          ? "text-blue-900"
                          : "text-gray-700"
                      }`}
                    >
                      {formatDate(pricingDate.date)}
                    </span>
                    {pricingDate.hasData && (
                      <span className="ml-2 text-xs text-gray-500">
                        {currentConfig.hasDataLabel}
                      </span>
                    )}
                  </div>
                </button>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleStartEdit(pricingDate.id, pricingDate.date)
                    }
                    className="p-1"
                  >
                    <Edit2 className="w-4 h-4 text-gray-600" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(pricingDate.id)}
                    className="p-1 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </div>
              </>
            )}
          </div>
        ))}

        {isAdding && (
          <div className="flex items-center gap-2 p-3 rounded-lg border border-blue-300 bg-blue-50">
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1"
              autoFocus
            />
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleAddDate}
              disabled={!newDate}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Ajouter
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsAdding(false);
                setNewDate("");
              }}
            >
              Annuler
            </Button>
          </div>
        )}
      </div>

      {dates.length > 0 && activeDateId && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">{currentConfig.activeLabel}</span>
            <span className="font-medium text-gray-900">
              {formatDate(
                dates.find((d) => d.id === activeDateId)?.date ||
                  new Date()
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PricingDateSelector;