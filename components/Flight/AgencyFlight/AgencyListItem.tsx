"use client";

import type {
  FlightAgencyFormData,
  FlightAgencySeatFormData,
} from "@/types/flight";
import {
  clientTypeOptions,
  seatCategoryOptions,
  seatClassOptions,
  type SeatPurchaseItem,
} from "@/types/seatPurchase";
import BlockTitle from "@/components/BlockTitle";
import { Unlock, Lock, Eye, Trash2 } from "lucide-react";
import LabelBlock from "@/components/Form/LabelBlock";

interface AgencyListItemProps {
  agency: FlightAgencyFormData;
  seatPurchases: SeatPurchaseItem[];
  onEdit: (agency: any) => void;
  onDelete: (agencyId: string) => void;
  onToggleAccess: (agencyId: string, currentAccess: boolean) => void;
}

export default function AgenciesListItem({
  agency,
  seatPurchases,
  onEdit,
  onDelete,
  onToggleAccess,
}: AgencyListItemProps) {
  // Pour retrouver la classe à partir de l'assignation si elle n'est pas renseignée directement
  const getFlightClassName = (seatPurchaseId: string) => {
    const seatPurchase = seatPurchases.find((sp) => sp.id === seatPurchaseId);
    return seatPurchase?.seatClass || "N/A";
  };

  // Calcul du total de l'agence : on additionne pour chaque assignation
  const totalAmount =
    agency.flightAgencySeats?.reduce(
      (sum: number, seat: FlightAgencySeatFormData) => {
        // Calcul du "prix d'achat" par siège = prix de base + taxe d'aéroport
        const pricePerSeat = Number(seat.basePrice) + Number(seat.airportTax);
        return sum + pricePerSeat * Number(seat.quantity);
      },
      0
    ) || 0;

  return (
    <BlockTitle
      title="Tableau vente vol"
      icon={<i className="icon-building"></i>}
      color="#C7B198"
      rightElement={
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleAccess(agency.id, agency.hasAccess)}
            className={`p-2 rounded-full ${
              agency.hasAccess
                ? "bg-green-100 text-green-600 hover:bg-green-200"
                : "bg-red-100 text-red-600 hover:bg-red-200"
            }`}
            title={agency.hasAccess ? "Retirer l'accès" : "Donner l'accès"}
          >
            {agency.hasAccess ? <Unlock size={18} /> : <Lock size={18} />}
          </button>
          <button
            onClick={() => onEdit(agency)}
            className="p-2 rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200"
            title="Modifier"
          >
            <Eye size={18} />
          </button>
          <button
            onClick={() => onDelete(agency.id)}
            className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
            title="Supprimer"
          >
            <Trash2 size={18} />
          </button>
        </div>
      }
      rightElementOutside={
        <>
          <div className="flex items-center justify-center p-3 bg-white rounded-md shadow-sm">
            <LabelBlock
              className={{
                label:
                  "bg-primary-1000 after:bg-primary-1000 text-black-500 w-fit",
              }}
              label="Nom de l'agence"
            >
              <div className="flex items-center gap-2 px-4">
                {agency.agencyName}
              </div>
            </LabelBlock>
          </div>
          {agency.responsibleName && (
            <div className="flex items-center justify-center p-3 bg-white rounded-md shadow-sm">
              <LabelBlock
                className={{
                  label:
                    "bg-primary-1000 after:bg-primary-1000 text-black-500 w-fit",
                }}
                label="Nom du responsable"
              >
                <div className="flex items-center gap-2 px-4">
                  {agency.responsibleName}
                  {agency.responsibleRole && (
                    <div className="text-sm text-gray-500">
                      ({agency.responsibleRole})
                    </div>
                  )}
                </div>
              </LabelBlock>
            </div>
          )}
        </>
      }
      classNames={{
        container: "bg-white shadow-md rounded-lg",
        titleContainer: "px-6 py-4",
        content: "px-6 py-4 border-t",
        rightElementOutside: "justify-start",
      }}
    >
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-primary-950 text-white">
            <tr>
              <th className="py-2 px-3 text-sm border text-center">
                Type client
              </th>
              <th className="py-2 px-3 text-sm border text-center">Classe</th>
              <th className="py-2 px-3 text-sm border text-center">
                Catégorie
              </th>
              <th className="py-2 px-3 text-sm border text-center">
                Nombre de sièges
              </th>
              <th className="py-2 px-3 text-sm border text-center">
                Prix de base
              </th>
              <th className="py-2 px-3 text-sm border text-center">
                Taxe aéroport
              </th>
              <th className="py-2 px-3 text-sm border text-center">
                Prix vente avec T.A
              </th>
              <th className="py-2 px-3 text-sm border text-center">
                Prix total
              </th>
            </tr>
          </thead>
          <tbody>
            {agency.flightAgencySeats?.map((seat: any, index: number) => {
              // Prix d'achat par siège = basePrice + airportTax
              const pricePerSeat =
                Number(seat.basePrice) + Number(seat.airportTax);
              return (
                <tr key={seat.id} className="bg-white">
                  <td className="p-2 border text-center font-medium">
                    {clientTypeOptions.find(
                      (opt) => opt.value === seat.clientType
                    )?.label ||
                      seat.clientType ||
                      "N/A"}
                  </td>
                  <td className="p-2 border text-center font-medium">
                    {seatClassOptions.find(
                      (opt) => opt.value === seat.seatClass
                    )?.label ||
                      seat.seatClass ||
                      "N/A"}
                  </td>
                  <td className="p-2 border text-center font-medium">
                    {seatCategoryOptions.find(
                      (opt) => opt.value === seat.category
                    )?.label ||
                      seat.category ||
                      "N/A"}
                  </td>
                  <td className="p-2 border text-center">{seat.quantity}</td>
                  <td className="p-2 border text-center">
                    {Number(seat.basePrice).toFixed(2)} €
                  </td>
                  <td className="p-2 border text-center">
                    {Number(seat.airportTax).toFixed(2)} €
                  </td>
                  <td className="p-2 border text-center">
                    {pricePerSeat.toFixed(2)} €
                  </td>
                  <td className="p-2 border text-center font-semibold">
                    {(pricePerSeat * Number(seat.quantity)).toFixed(2)} €
                  </td>
                </tr>
              );
            })}
            <tr className="bg-primary-100 font-semibold border-t-2 border-primary-500">
              <td colSpan={7} className="p-2 border text-right">
                Total
              </td>
              <td className="p-2 border text-center font-bold">
                {totalAmount.toFixed(2)} €
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </BlockTitle>
  );
}
