"use client";

import { Modal } from "@/components/ui/Modal";
import Button from "@/components/Button";
import { AlertTriangle, Calendar } from "lucide-react";

interface OverlappingPeriod {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

interface OverlapConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  overlappingPeriods: OverlappingPeriod[];
  newPeriodDates: {
    startDate: string;
    endDate: string;
    name: string;
  };
}

export default function OverlapConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  overlappingPeriods,
  newPeriodDates,
}: OverlapConfirmationModalProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Attention: Chevauchement de périodes détecté"
      classNames={{
        content: "max-w-2xl",
      }}
    >
      <div className="space-y-6">
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="space-y-2">
            <p className="text-sm font-medium text-amber-900">
              La période que vous souhaitez créer chevauche avec{" "}
              {overlappingPeriods.length === 1
                ? "une période existante"
                : `${overlappingPeriods.length} périodes existantes`}
              .
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <h4 className="font-medium text-blue-900">
                Nouvelle période : {newPeriodDates.name}
              </h4>
            </div>
            <p className="text-sm text-blue-800">
              Du {formatDate(newPeriodDates.startDate)} au{" "}
              {formatDate(newPeriodDates.endDate)}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Périodes en conflit :</h4>
            {overlappingPeriods.map((period) => (
              <div
                key={period.id}
                className="p-3 bg-red-50 border border-red-200 rounded-lg"
              >
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-red-600" />
                  <span className="font-medium text-red-900">
                    {period.name}
                  </span>
                </div>
                <p className="text-sm text-red-800 ml-6">
                  Du {formatDate(period.startDate)} au{" "}
                  {formatDate(period.endDate)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            variant="primary"
            onClick={onConfirm}
            className="bg-amber-600 hover:bg-amber-700"
          >
            Confirmer et créer quand même
          </Button>
        </div>
      </div>
    </Modal>
  );
}
