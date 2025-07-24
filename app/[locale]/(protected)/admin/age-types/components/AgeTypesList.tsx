"use client";

import { Switch } from "@headlessui/react";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/outline";
import { AgeType } from "@prisma/client";
import Image from "next/image";
import { PARENT_ROOM_TYPES } from "@/types/age-types";
import { getAgeTypeRowStyle } from "@/utils/ageTypeColors";

interface AgeTypesListProps {
  ageTypes: AgeType[];
  isLoading: boolean;
  onEdit: (ageType: AgeType) => void;
  onToggleStatus: (id: string, isActive: boolean) => void;
  onDelete: (id: string) => void;
}

export default function AgeTypesList({
  ageTypes,
  isLoading,
  onEdit,
  onToggleStatus,
  onDelete,
}: AgeTypesListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-700"></div>
      </div>
    );
  }

  if (ageTypes.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 text-center">
        <p className="text-gray-500">Aucun type d'âge n'a été créé</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th
              scope="col"
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              Type de base
            </th>
            <th
              scope="col"
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              Icône
            </th>
            <th
              scope="col"
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              Libellé
            </th>
            <th
              scope="col"
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              Plage d'Âge
            </th>
            <th
              scope="col"
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              En dehors de la chambre des parents
            </th>
            <th
              scope="col"
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              Associations
            </th>
            <th
              scope="col"
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              Statut
            </th>
            <th
              scope="col"
              className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"
            >
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {ageTypes.map((ageType) => {
            const unitLabel = ageType.ageUnit === "MONTHS" ? "mois" : "ans";
            const displayLabel = ageType.includeAgeRange
              ? `${ageType.label} (${ageType.minAge}-${ageType.maxAge} ${unitLabel})`
              : ageType.label;

            const iconPath = ageType.iconPath || "/svgs/icons/child.svg";

            const canBeOutsideParentRoom = PARENT_ROOM_TYPES.includes(
              ageType.baseType as any
            );

            const rowStyle = getAgeTypeRowStyle(ageType);
            const inactiveOverlay = !ageType.isActive ? { opacity: 0.6 } : {};
            const combinedStyle = { ...rowStyle, ...inactiveOverlay };

            return (
              <tr key={ageType.id} style={combinedStyle}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {ageType.baseType.charAt(0).toUpperCase() +
                    ageType.baseType.slice(1)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  <Image
                    src={iconPath}
                    alt="Icône du type d'âge"
                    width={24}
                    height={24}
                    className="text-gray-700"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {displayLabel}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {ageType.minAge} - {ageType.maxAge} {unitLabel}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {canBeOutsideParentRoom ? (
                    ageType.outsideParentRoom ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Oui
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        Non
                      </span>
                    )
                  ) : (
                    <span className="text-gray-400">N/A</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <div className="flex gap-2">
                    {ageType.isGlobalForHostings && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        Global Hébergements
                      </span>
                    )}
                    {ageType.isGlobalForFlights && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        Global Vols
                      </span>
                    )}
                    {!ageType.isGlobalForHostings &&
                      !ageType.isGlobalForFlights && (
                        <span className="text-gray-400">Manuelle</span>
                      )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <Switch
                    checked={ageType.isActive}
                    onChange={() =>
                      onToggleStatus(ageType.id, ageType.isActive)
                    }
                    className={`${
                      ageType.isActive ? "bg-teal-700" : "bg-gray-200"
                    } relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none`}
                  >
                    <span
                      className={`${
                        ageType.isActive ? "translate-x-6" : "translate-x-1"
                      } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                    />
                  </Switch>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => onEdit(ageType)}
                    className="text-teal-700 hover:text-teal-900 mr-2"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => onDelete(ageType.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
