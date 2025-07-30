import { useState, useMemo, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import BlockTitle from "@/components/BlockTitle";
import Input from "@/components/Form/Input";
import Button from "@/components/Button";
import Checkbox from "@/components/Form/Checkbox";
import { Calendar } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import useSWR from "swr";
import { TripAccommodationPartialPricing } from "@/types/trip";
import { PricingPeriod, PricingSubPeriod } from "@prisma/client";
import { fetcher } from "@/utils/request";

interface PeriodWithSubPeriods extends PricingPeriod {
  subPeriods: PricingSubPeriod[];
}

interface PeriodSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  hostingId: string;
  pricingPeriodId: string | null;
  partialPricings: TripAccommodationPartialPricing[];
  onSave: (
    periodId: string,
    partialPricings: TripAccommodationPartialPricing[]
  ) => void;
}

export default function PeriodSelectionModal({
  isOpen,
  onClose,
  hostingId,
  pricingPeriodId,
  partialPricings,
  onSave,
}: PeriodSelectionModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDateSearch, setShowDateSearch] = useState(false);
  const [searchDate, setSearchDate] = useState("");
  const [selectedPeriodId, setSelectedPeriodId] = useState(pricingPeriodId);
  const [tempPartialPricings, setTempPartialPricings] =
    useState<TripAccommodationPartialPricing[]>(partialPricings);

  // Mettre à jour l'état quand les props changent
  useEffect(() => {
    setSelectedPeriodId(pricingPeriodId);
    setTempPartialPricings(partialPricings);
  }, [pricingPeriodId, partialPricings]);

  // Récupérer les périodes
  const { data: periods, isLoading } = useSWR<PeriodWithSubPeriods[]>(
    hostingId ? `/api/hosting/${hostingId}/periods` : null,
    fetcher
  );

  // Filtrer les périodes
  const filteredPeriods = useMemo(() => {
    if (!periods) return [];

    let filtered = periods;

    // Recherche par nom
    if (searchTerm) {
      filtered = filtered.filter((p) =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Recherche par date
    if (searchDate) {
      const date = new Date(searchDate);
      filtered = filtered.filter(
        (p) => date >= new Date(p.startDate) && date <= new Date(p.endDate)
      );
    }

    return filtered;
  }, [periods, searchTerm, searchDate]);

  // Vérifier si une sous-période est en tarification partielle
  const isSubPeriodPartial = (subPeriodId: string) => {
    return tempPartialPricings.some(
      (p) => p.subPeriodId === subPeriodId && p.isPartial
    );
  };

  // Toggle sous-période
  const handleToggleSubPeriod = (subPeriodId: string, checked: boolean) => {
    setTempPartialPricings((prev) => {
      const existing = prev.find((p) => p.subPeriodId === subPeriodId);

      if (existing) {
        return prev.map((p) =>
          p.subPeriodId === subPeriodId ? { ...p, isPartial: checked } : p
        );
      } else {
        return [
          ...prev,
          {
            id: "",
            tripAccommodationId: "",
            subPeriodId,
            isPartial: checked,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ];
      }
    });
  };

  // Toggle toutes les sous-périodes d'une période
  const handleToggleAllSubPeriods = (
    period: PeriodWithSubPeriods,
    checked: boolean
  ) => {
    const subPeriodIds = period.subPeriods.map((sp) => sp.id);

    setTempPartialPricings((prev) => {
      const filtered = prev.filter(
        (p) => !subPeriodIds.includes(p.subPeriodId)
      );

      if (checked) {
        const newPartials = period.subPeriods.map((sp) => ({
          id: "",
          tripAccommodationId: "",
          subPeriodId: sp.id,
          isPartial: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }));
        return [...filtered, ...newPartials];
      }

      return filtered;
    });
  };

  // Vérifier si toutes les sous-périodes sont cochées
  const areAllSubPeriodsChecked = (period: PeriodWithSubPeriods) => {
    return period.subPeriods.every((sp) => isSubPeriodPartial(sp.id));
  };

  // Sauvegarder
  const handleSave = () => {
    if (selectedPeriodId) {
      // Filtrer uniquement les tarifications partielles de la période sélectionnée
      const selectedPeriod = periods?.find((p) => p.id === selectedPeriodId);

      const relevantPartials = tempPartialPricings.filter((pp) => {
        return selectedPeriod?.subPeriods.some(
          (sp) => sp.id === pp.subPeriodId
        );
      });

      onSave(selectedPeriodId, relevantPartials);
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <BlockTitle
          color="#1B4965"
          title="Sélection de la période tarifaire"
          classNames={{
            title: "text-white",
            container: "pb-0",
            content: "p-0",
          }}
        />
      }
    >
      <div className="space-y-4 p-4">
        {/* Barre de recherche */}
        <div className="flex gap-2">
          <Input
            placeholder="Rechercher par nom..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1"
          />
          <Button
            variant="secondary"
            onClick={() => setShowDateSearch(!showDateSearch)}
            className="flex items-center gap-2"
          >
            <Calendar size={16} />
          </Button>
        </div>

        {/* Recherche par date */}
        {showDateSearch && (
          <Input
            type="date"
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
            placeholder="Rechercher par date..."
          />
        )}

        {/* Liste des périodes */}
        <div className="max-h-96 overflow-y-auto space-y-2">
          {isLoading ? (
            <div className="text-center py-4">Chargement...</div>
          ) : filteredPeriods.length === 0 ? (
            <div className="text-center py-4 text-gray-500">
              Aucune période trouvée
            </div>
          ) : (
            filteredPeriods.map((period) => (
              <div key={period.id} className="border rounded-lg p-3">
                {/* En-tête période */}
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="period"
                    checked={selectedPeriodId === period.id}
                    onChange={() => setSelectedPeriodId(period.id)}
                    className="mt-1 h-4 w-4 text-blue-600"
                  />
                  <div className="flex-1">
                    <div className="font-medium">{period.name}</div>
                    <div className="text-sm text-gray-500">
                      {format(new Date(period.startDate), "dd/MM/yyyy", {
                        locale: fr,
                      })}{" "}
                      -
                      {format(new Date(period.endDate), "dd/MM/yyyy", {
                        locale: fr,
                      })}
                    </div>

                    {/* Sous-périodes */}
                    {selectedPeriodId === period.id &&
                      period.subPeriods.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {/* Checkbox pour toutes les sous-périodes */}
                          <Checkbox
                            label="Toutes les sous-périodes en tarif partiel"
                            checked={areAllSubPeriodsChecked(period)}
                            onChange={(
                              e: React.ChangeEvent<HTMLInputElement>
                            ) =>
                              handleToggleAllSubPeriods(
                                period,
                                e.target.checked
                              )
                            }
                            className={{
                              container: "font-medium text-sm",
                              label: "text-blue-700",
                            }}
                          />

                          {/* Liste des sous-périodes */}
                          <div className="ml-6 space-y-1">
                            {period.subPeriods.map((subPeriod) => (
                              <Checkbox
                                key={subPeriod.id}
                                label={`${format(
                                  new Date(subPeriod.startDate),
                                  "dd/MM/yyyy",
                                  { locale: fr }
                                )} - ${format(
                                  new Date(subPeriod.endDate),
                                  "dd/MM/yyyy",
                                  { locale: fr }
                                )} - Tarif partiel`}
                                checked={isSubPeriodPartial(subPeriod.id)}
                                onChange={(
                                  e: React.ChangeEvent<HTMLInputElement>
                                ) =>
                                  handleToggleSubPeriod(
                                    subPeriod.id,
                                    e.target.checked
                                  )
                                }
                                className={{
                                  container: "text-sm",
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={!selectedPeriodId}>
            Enregistrer
          </Button>
        </div>
      </div>
    </Modal>
  );
}
