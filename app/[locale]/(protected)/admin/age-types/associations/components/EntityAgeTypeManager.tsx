import { XMarkIcon as XIcon, PlusIcon } from "@heroicons/react/24/solid";
import type {
  AgeTypeBasic,
  EntityAgeTypeWithAgeType,
  EntityType,
} from "@/types/hosting-age-types";
import Image from "next/image";

interface EntityAgeTypeManagerProps {
  entityType: EntityType;
  selectedAgeTypes: EntityAgeTypeWithAgeType[];
  availableAgeTypes: AgeTypeBasic[];
  isLoading: boolean;
  isSubmitting: boolean;
  overlapError: string | null;
  onAddAgeType: (ageType: AgeTypeBasic) => void;
  onRemoveAgeType: (ageType: EntityAgeTypeWithAgeType) => void;
  onSubmit: () => void;
  onUpdateMaxAgeDelta?: (
    ageTypeId: string,
    value: number | null | undefined
  ) => void;
}

const ENTITY_LABELS = {
  hosting: {
    title: "hébergement",
    plural: "hébergements",
  },
  flight: {
    title: "vol",
    plural: "vols",
  },
};

export default function EntityAgeTypeManager({
  entityType,
  selectedAgeTypes,
  availableAgeTypes,
  isLoading,
  isSubmitting,
  overlapError,
  onAddAgeType,
  onRemoveAgeType,
  onSubmit,
  onUpdateMaxAgeDelta,
}: EntityAgeTypeManagerProps) {
  const labels = ENTITY_LABELS[entityType];

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 flex justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-700"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">
          Gestion des types d'âge pour le {labels.title}
        </h2>
      </div>

      {/* Types d'âge disponibles */}
      <div className="mb-6">
        <h3 className="text-lg font-medium mb-3 text-gray-700">
          Types d'âge disponibles
        </h3>
        {availableAgeTypes.length === 0 ? (
          <p className="text-gray-500 text-sm">
            Tous les types d'âge sont déjà associés à ce {labels.title}.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {availableAgeTypes.map((ageType) => (
              <div
                key={ageType.id}
                className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                <div className="flex items-center space-x-3">
                  {ageType.iconPath && (
                    <div className="relative w-8 h-8">
                      <Image
                        src={ageType.iconPath}
                        alt={ageType.label}
                        fill
                        className="object-contain"
                      />
                    </div>
                  )}
                  <div>
                    <span className="font-medium">{ageType.label}</span>
                    <span className="text-gray-500 text-sm ml-2">
                      ({ageType.minAge} - {ageType.maxAge} ans)
                    </span>
                    {ageType.outsideParentRoom && (
                      <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        Hors chambre parent
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => onAddAgeType(ageType)}
                  className="p-1 text-teal-600 hover:text-teal-800"
                >
                  <PlusIcon className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Types d'âge associés */}
      <div className="mb-6">
        <h3 className="text-lg font-medium mb-3 text-gray-700">
          Types d'âge associés ({selectedAgeTypes.length})
        </h3>
        {selectedAgeTypes.length === 0 ? (
          <p className="text-gray-500 text-sm">
            Aucun type d'âge associé à ce {labels.title}.
          </p>
        ) : (
          <div className="space-y-2">
            {selectedAgeTypes.map((association, index) => (
              <div
                key={association.id}
                className="flex flex-col p-3 border border-teal-200 bg-teal-50 rounded-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1">
                    <span className="text-sm text-gray-500">#{index + 1}</span>
                    {association.ageType.iconPath && (
                      <div className="relative w-8 h-8">
                        <Image
                          src={association.ageType.iconPath}
                          alt={association.ageType.label}
                          fill
                          className="object-contain"
                        />
                      </div>
                    )}
                    <div>
                      <span className="font-medium">
                        {association.ageType.label}
                      </span>
                      <span className="text-gray-500 text-sm ml-2">
                        ({association.ageType.minAge} -{" "}
                        {association.ageType.maxAge} ans)
                      </span>
                      {association.ageType.outsideParentRoom && (
                        <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Hors chambre parent
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => onRemoveAgeType(association)}
                    className="p-1 text-red-600 hover:text-red-800"
                  >
                    <XIcon className="w-5 h-5" />
                  </button>
                </div>
                {onUpdateMaxAgeDelta && (
                  <div className="mt-2 ml-11 flex items-center gap-2">
                    <label
                      htmlFor={`delta-${association.id}`}
                      className="text-xs text-gray-600 whitespace-nowrap"
                    >
                      Tolérance (mois):
                    </label>
                    <input
                      id={`delta-${association.id}`}
                      type="number"
                      min="0"
                      className="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500"
                      placeholder={
                        association.ageType.maxAgeDeltaInMonths?.toString() ||
                        "0"
                      }
                      value={
                        association.maxAgeDeltaInMonths !== undefined &&
                        association.maxAgeDeltaInMonths !== null
                          ? association.maxAgeDeltaInMonths
                          : ""
                      }
                      onChange={(e) => {
                        const value = e.target.value;
                        onUpdateMaxAgeDelta(
                          association.ageTypeId,
                          value === "" ? undefined : Number(value)
                        );
                      }}
                    />
                    <span className="text-xs text-gray-500">
                      {association.maxAgeDeltaInMonths === undefined ||
                      association.maxAgeDeltaInMonths === null
                        ? `(Défaut: ${
                            association.ageType.maxAgeDeltaInMonths ?? 0
                          } mois)`
                        : ""}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Alerte de chevauchement */}
      {overlapError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm font-medium">⚠️ Attention</p>
          <p className="text-red-700 text-sm">{overlapError}</p>
        </div>
      )}

      {/* Message informatif pour les chevauchements autorisés */}
      <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-blue-800 text-sm font-medium">ℹ️ Information</p>
        <p className="text-blue-700 text-sm">
          Les chevauchements de tranches d'âge sont autorisés si au moins un des
          types d'âge est marqué comme "Hors chambre parent".
        </p>
      </div>

      {/* Bouton de sauvegarde */}
      <div className="flex justify-end">
        <button
          onClick={onSubmit}
          disabled={isSubmitting || selectedAgeTypes.length === 0}
          className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Enregistrement..." : "Enregistrer les associations"}
        </button>
      </div>
    </div>
  );
}
