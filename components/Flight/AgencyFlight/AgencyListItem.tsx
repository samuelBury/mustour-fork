"use client";

import { FlightAgencyFormData } from "@/types/flight";
import { SeatPurchaseItem } from "@/types/seatPurchase";
import BlockTitle from "@/components/BlockTitle";
import { Unlock, Lock, Eye, Trash2, Briefcase, User } from "lucide-react";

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
  const getFlightClassName = (seatPurchaseId: string) => {
    const seatPurchase = seatPurchases.find((sp) => sp.id === seatPurchaseId);
    return seatPurchase?.seatClass || "N/A";
  };

  return (
    <BlockTitle
      title={agency.agencyName}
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
      classNames={{
        container: "bg-white shadow-md rounded-lg",
        titleContainer: "px-6 py-4 justify-between",
        content: "px-6 py-4 border-t",
      }}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div>
          <h4 className="text-xs font-semibold uppercase text-gray-500 mb-1">
            Total des sièges
          </h4>
          <div className="text-lg font-bold">{agency.totalSeats}</div>
        </div>
        {agency.responsibleName && (
          <div>
            <h4 className="text-xs font-semibold uppercase text-gray-500 mb-1 flex items-center gap-1">
              <User className="w-3 h-3" /> Responsable
            </h4>
            <div className="font-medium">
              {agency.responsibleName}
              {agency.responsibleRole && (
                <span className="text-sm text-gray-500 ml-1">
                  ({agency.responsibleRole})
                </span>
              )}
            </div>
          </div>
        )}
        <div>
          <h4 className="text-xs font-semibold uppercase text-gray-500 mb-1 flex items-center gap-1">
            <Briefcase className="w-3 h-3" /> Statut
          </h4>
          <div
            className={`font-medium ${
              agency.hasAccess ? "text-green-600" : "text-red-600"
            }`}
          >
            {agency.hasAccess ? "Accès autorisé" : "Accès non autorisé"}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <h4 className="text-sm font-semibold mb-2">
          Sièges attribués par classe
        </h4>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Classe
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nombre de sièges
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Prix de base
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Taxe aéroport
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Prix total
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {agency.flightAgencySeats?.map((seat: any) => (
                <tr key={seat.id}>
                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                    {seat.flightClass?.name ||
                      getFlightClassName(seat.seatPurchaseId)}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                    {seat.seatCount}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                    {Number(seat.basePrice).toFixed(2)} €
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                    {Number(seat.airportTax).toFixed(2)} €
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-semibold">
                    {(
                      (seat.basePrice + seat.airportTax) *
                      seat.seatCount
                    ).toFixed(2)}{" "}
                    €
                  </td>
                </tr>
              ))}
              <tr className="bg-gray-50">
                <td
                  colSpan={4}
                  className="px-4 py-2 whitespace-nowrap text-sm font-bold text-right"
                >
                  Total
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-bold">
                  {agency.flightAgencySeats
                    ?.reduce(
                      (sum: number, seat: any) =>
                        sum +
                        (seat.basePrice + seat.airportTax) * seat.seatCount,
                      0
                    )
                    .toFixed(2)}{" "}
                  €
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </BlockTitle>
  );
}
