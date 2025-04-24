// useHostingAgeTypes.ts

// HostingAgeTypeManager.tsx
import { XMarkIcon as XIcon, PlusIcon } from "@heroicons/react/24/solid";
import { useHostingAgeTypes } from "@/hooks/useHostingAgeType";
import type {
  HostingAgeTypeManagerProps,
  AgeTypeBasic,
} from "@/types/hosting-age-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { iconMapping } from "@/app/fontawesome";

// Étendre le type AgeTypeBasic pour s'assurer qu'il a iconClass
interface AgeTypeWithIcon extends AgeTypeBasic {
  iconClass?: string;
}

export default function HostingAgeTypeManager({
  hostingId,
  onSuccess,
}: HostingAgeTypeManagerProps) {
  const {
    hostingData,
    error,
    availableAgeTypes,
    selectedAgeTypes,
    isSubmitting,
    overlapError,
    handleAddAgeType,
    handleRemoveAgeType,
    handleSubmit,
  } = useHostingAgeTypes({ hostingId, onSuccess });

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-red-500">
          Une erreur est survenue lors du chargement des données.
        </div>
      </div>
    );
  }

  if (!hostingData) {
    return (
      <div className="bg-white rounded-lg shadow p-6 flex justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-700"></div>
      </div>
    );
  }

  const { title, city, country } = hostingData.data;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-gray-500">
          {city}, {country}
        </p>
      </div>

      {overlapError && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-red-500"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm">{overlapError}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-medium mb-3">Types d'Âge Disponibles</h3>
          {availableAgeTypes.length === 0 ? (
            <p className="text-gray-500 p-4 bg-gray-50 rounded">
              Tous les types d'âge actifs sont déjà associés à cet hébergement.
            </p>
          ) : (
            <ul className="space-y-2">
              {availableAgeTypes.map((ageType) => {
                // Caster en AgeTypeWithIcon pour accéder à iconClass
                const typedAgeType = ageType as AgeTypeWithIcon;
                const iconClass = typedAgeType.iconClass || "fa-solid fa-child";

                return (
                  <li
                    key={ageType.id}
                    className="flex justify-between items-center p-3 bg-gray-50 rounded"
                  >
                    <div className="flex items-center gap-2">
                      <FontAwesomeIcon
                        icon={iconMapping[iconClass]}
                        className="text-gray-700"
                      />
                      <div>
                        <div className="font-medium">{ageType.label}</div>
                        <div className="text-sm text-gray-500">
                          {ageType.minAge} - {ageType.maxAge} ans
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleAddAgeType(ageType)}
                      className="p-1 rounded-full bg-teal-100 text-teal-700 hover:bg-teal-200"
                    >
                      <PlusIcon className="h-5 w-5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div>
          <h3 className="text-lg font-medium mb-3">Types d'Âge Associés</h3>
          {selectedAgeTypes.length === 0 ? (
            <p className="text-gray-500 p-4 bg-gray-50 rounded">
              Aucun type d'âge n'est associé à cet hébergement.
            </p>
          ) : (
            <ul className="space-y-2">
              {selectedAgeTypes.map((sat, idx) => {
                // Caster pour accéder à iconClass
                const typedAgeType = sat.ageType as AgeTypeWithIcon;
                const iconClass = typedAgeType.iconClass || "fa-solid fa-child";

                return (
                  <li
                    key={sat.ageTypeId}
                    className="flex justify-between items-center p-3 bg-teal-50 border-l-2 border-teal-500 rounded"
                  >
                    <div className="flex items-center">
                      <div className="bg-teal-200 text-teal-800 rounded-full w-6 h-6 flex items-center justify-center mr-3">
                        {idx + 1}
                      </div>
                      <FontAwesomeIcon
                        icon={iconMapping[iconClass]}
                        className="text-gray-700 mr-2"
                      />
                      <div>
                        <div className="font-medium">{sat.ageType.label}</div>
                        <div className="text-sm text-gray-500">
                          {sat.ageType.minAge} - {sat.ageType.maxAge} ans
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveAgeType(sat.ageTypeId)}
                      className="p-1 rounded-full bg-red-100 text-red-600 hover:bg-red-200 ml-1"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-6">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full py-2 px-4 bg-teal-700 text-white rounded-md hover:bg-teal-800 disabled:opacity-50"
            >
              {isSubmitting
                ? "Enregistrement..."
                : "Enregistrer les Associations"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
