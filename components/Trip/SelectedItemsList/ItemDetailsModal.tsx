"use client";
import React from "react";
import { Modal } from "@/components/ui/Modal";
import { OrganigrammeItem } from "@/types/trip";
import BlockTitle from "@/components/BlockTitle";
import LabelBlock from "@/components/Form/LabelBlock";
import { BaggageSection } from "@/components/Flight/BaggageSection";

interface ItemDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: OrganigrammeItem | null;
}

const ItemDetailsModal: React.FC<ItemDetailsModalProps> = ({
  isOpen,
  onClose,
  item,
}) => {
  if (!item) return null;

  const formatDate = (date: string | Date | undefined) => {
    if (!date) return "-";
    const dateObj = typeof date === "string" ? new Date(date) : date;
    return dateObj.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (date: string | Date | undefined, time?: string) => {
    if (!date) return "-";
    const dateObj = typeof date === "string" ? new Date(date) : date;
    const formattedDate = dateObj.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    return time ? `${formattedDate} à ${time}` : formattedDate;
  };

  const getStringValue = (value: any): string => {
    if (value === null || value === undefined) return "-";
    if (typeof value === "string") return value;
    if (typeof value === "number") return value.toString();
    if (value instanceof Date) return formatDate(value);
    return "-";
  };

  const getTitle = () => {
    switch (item.section) {
      case "transport":
        return `Vol ${
          item.direction?.aller
            ? "Aller"
            : item.direction?.retour
            ? "Retour"
            : ""
        }`;
      case "transfert":
        return `Transfert ${
          item.direction?.aller
            ? "Aller"
            : item.direction?.retour
            ? "Retour"
            : ""
        }`;
      case "hebergement":
        return "Hébergement";
      default:
        return "Détails";
    }
  };

  const renderFlightDetails = () => (
    <>
      {item.code && (
        <div className="grid grid-cols-2 gap-4">
          <LabelBlock label="Code vol">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.code)}
            </div>
          </LabelBlock>
          {item.transportCompany && (
            <LabelBlock label="Compagnie">
              <div className="p-2 bg-gray-50 rounded">
                {getStringValue(item.transportCompany)}
              </div>
            </LabelBlock>
          )}
        </div>
      )}

      <BlockTitle title="Départ" color="#5B9BAF" defaultFolded={false}>
        <div className="grid grid-cols-2 gap-4">
          <LabelBlock label="Ville">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.departureCity)}
            </div>
          </LabelBlock>
          <LabelBlock label="Aéroport">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.departureLocation)}
            </div>
          </LabelBlock>
          <LabelBlock label="Date et heure">
            <div className="p-2 bg-gray-50 rounded">
              {formatDateTime(
                item.departureDate as string | Date,
                item.departureTime as string
              )}
            </div>
          </LabelBlock>
          {item.departureTerminal && (
            <LabelBlock label="Terminal">
              <div className="p-2 bg-gray-50 rounded">
                {getStringValue(item.departureTerminal)}
              </div>
            </LabelBlock>
          )}
        </div>
      </BlockTitle>

      <BlockTitle title="Arrivée" color="#5B9BAF" defaultFolded={false}>
        <div className="grid grid-cols-2 gap-4">
          <LabelBlock label="Ville">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.arrivalCity)}
            </div>
          </LabelBlock>
          <LabelBlock label="Aéroport">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.arrivalLocation)}
            </div>
          </LabelBlock>
          <LabelBlock label="Date et heure">
            <div className="p-2 bg-gray-50 rounded">
              {formatDateTime(
                item.arrivalDate as string | Date,
                item.arrivalTime as string
              )}
            </div>
          </LabelBlock>
          {item.arrivalTerminal && (
            <LabelBlock label="Terminal">
              <div className="p-2 bg-gray-50 rounded">
                {getStringValue(item.arrivalTerminal)}
              </div>
            </LabelBlock>
          )}
        </div>
      </BlockTitle>

      {(item.handLuggageCount !== undefined ||
        item.holdLuggageCount !== undefined) && (
        <BlockTitle title="Bagages" color="#5B9BAF" defaultFolded={false}>
          <div className="flex justify-center py-4">
            <BaggageSection
              handLuggageCount={(item.handLuggageCount as number) || 0}
              holdLuggageCount={(item.holdLuggageCount as number) || 0}
            />
          </div>
        </BlockTitle>
      )}

      {item.stopovers && (
        <BlockTitle title="Escales" color="#5B9BAF" defaultFolded={false}>
          <div className="p-2 bg-gray-50 rounded">
            {getStringValue(item.stopovers)}
          </div>
        </BlockTitle>
      )}

      {item.totalSeats && (
        <LabelBlock label="Nombre total de sièges">
          <div className="p-2 bg-gray-50 rounded">
            {getStringValue(item.totalSeats)}
          </div>
        </LabelBlock>
      )}
    </>
  );

  const renderTransferDetails = () => (
    <>
      <BlockTitle title="Trajet" color="#E67E22" defaultFolded={false}>
        <div className="grid grid-cols-2 gap-4">
          <LabelBlock label="Ville de départ">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.departureCity)}
            </div>
          </LabelBlock>
          <LabelBlock label="Ville d'arrivée">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.arrivalCity)}
            </div>
          </LabelBlock>
          {item.departureCountry && (
            <LabelBlock label="Pays de départ">
              <div className="p-2 bg-gray-50 rounded">
                {getStringValue(item.departureCountry)}
              </div>
            </LabelBlock>
          )}
          {item.arrivalCountry && (
            <LabelBlock label="Pays d'arrivée">
              <div className="p-2 bg-gray-50 rounded">
                {getStringValue(item.arrivalCountry)}
              </div>
            </LabelBlock>
          )}
          <LabelBlock label="Date de départ">
            <div className="p-2 bg-gray-50 rounded">
              {formatDateTime(item.departureDate as string | Date)}
            </div>
          </LabelBlock>
          <LabelBlock label="Date d'arrivée">
            <div className="p-2 bg-gray-50 rounded">
              {formatDateTime(item.arrivalDate as string | Date)}
            </div>
          </LabelBlock>
        </div>
      </BlockTitle>

      {item.linkedFlightId && (
        <BlockTitle title="Vol associé" color="#E67E22" defaultFolded={false}>
          <LabelBlock label="ID du vol lié">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.linkedFlightId)}
            </div>
          </LabelBlock>
        </BlockTitle>
      )}

      {item.description && (
        <BlockTitle title="Description" color="#E67E22" defaultFolded={false}>
          <div className="p-2 bg-gray-50 rounded whitespace-pre-wrap">
            {getStringValue(item.description)}
          </div>
        </BlockTitle>
      )}
    </>
  );

  const renderAccommodationDetails = () => (
    <>
      <BlockTitle
        title="Informations de l'hébergement"
        color="#27AE60"
        defaultFolded={false}
      >
        <div className="grid grid-cols-2 gap-4">
          {item.title && (
            <div className="col-span-2">
              <LabelBlock label="Nom de l'hébergement">
                <div className="p-2 bg-gray-50 rounded">
                  {getStringValue(item.title)}
                </div>
              </LabelBlock>
            </div>
          )}
        </div>
      </BlockTitle>

      <BlockTitle title="Localisation" color="#27AE60" defaultFolded={false}>
        <div className="grid grid-cols-2 gap-4">
          {item.city && (
            <LabelBlock label="Ville">
              <div className="p-2 bg-gray-50 rounded">
                {getStringValue(item.city)}
              </div>
            </LabelBlock>
          )}
          {item.country && (
            <LabelBlock label="Pays">
              <div className="p-2 bg-gray-50 rounded">
                {getStringValue(item.country)}
              </div>
            </LabelBlock>
          )}
          {item.address && (
            <div className="col-span-2">
              <LabelBlock label="Adresse">
                <div className="p-2 bg-gray-50 rounded">
                  {getStringValue(item.address)}
                </div>
              </LabelBlock>
            </div>
          )}
        </div>
      </BlockTitle>

      {(item.checkInDate || item.checkOutDate) && (
        <BlockTitle
          title="Dates du séjour"
          color="#27AE60"
          defaultFolded={false}
        >
          <div className="grid grid-cols-2 gap-4">
            {item.checkInDate && (
              <LabelBlock label="Date d'arrivée (Check-in)">
                <div className="p-2 bg-gray-50 rounded">
                  {formatDate(item.checkInDate as string | Date)}
                </div>
              </LabelBlock>
            )}
            {item.checkOutDate && (
              <LabelBlock label="Date de départ (Check-out)">
                <div className="p-2 bg-gray-50 rounded">
                  {formatDate(item.checkOutDate as string | Date)}
                </div>
              </LabelBlock>
            )}
          </div>
        </BlockTitle>
      )}

      {item.pricingPeriodId && (
        <BlockTitle
          title="Période tarifaire"
          color="#27AE60"
          defaultFolded={false}
        >
          <LabelBlock label="ID de la période">
            <div className="p-2 bg-gray-50 rounded">
              {getStringValue(item.pricingPeriodId)}
            </div>
          </LabelBlock>
          {item.partialPricings && item.partialPricings.length > 0 && (
            <LabelBlock label="Tarifications partielles">
              <div className="p-2 bg-gray-50 rounded">
                {item.partialPricings.length} période(s) partielle(s)
              </div>
            </LabelBlock>
          )}
        </BlockTitle>
      )}

      {item.description && (
        <BlockTitle title="Description" color="#27AE60" defaultFolded={false}>
          <div className="p-2 bg-gray-50 rounded whitespace-pre-wrap">
            {getStringValue(item.description)}
          </div>
        </BlockTitle>
      )}

      {item.amenities && (
        <BlockTitle title="Équipements" color="#27AE60" defaultFolded={false}>
          <div className="p-2 bg-gray-50 rounded">
            {getStringValue(item.amenities)}
          </div>
        </BlockTitle>
      )}
    </>
  );

  const renderDetails = () => {
    switch (item.section) {
      case "transport":
        return renderFlightDetails();
      case "transfert":
        return renderTransferDetails();
      case "hebergement":
        return renderAccommodationDetails();
      default:
        return (
          <div className="text-center text-gray-500">
            Aucun détail disponible pour ce type d'élément
          </div>
        );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={getTitle()}
      classNames={{
        content: "max-w-4xl max-h-[85vh]",
      }}
    >
      <div className="space-y-4">{renderDetails()}</div>

      {item.pax !== undefined && item.pax !== null && (
        <div className="mt-4 pt-4 border-t">
          <LabelBlock label="Capacité maximale">
            <div className="p-2 bg-blue-50 rounded text-center font-semibold">
              {getStringValue(item.pax)}{" "}
              {item.section === "hebergement" ? "personnes" : "passagers"}
            </div>
          </LabelBlock>
        </div>
      )}
    </Modal>
  );
};

export default ItemDetailsModal;
