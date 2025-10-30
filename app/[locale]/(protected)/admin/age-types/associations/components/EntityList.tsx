"use client";

import { EntityType, Hosting, Flight } from "@/types/hosting-age-types";

type Entity = Hosting | Flight;

interface EntityListProps {
  entities: Entity[];
  isLoading: boolean;
  onSelectEntity: (entity: Entity) => void;
  selectedEntityId: string | null;
  entityType: EntityType;
}

const ENTITY_CONFIGS = {
  hosting: {
    noItemsMessage: "Aucun hébergement trouvé",
    getTitle: (entity: Hosting) => entity.title,
    getLocation: (entity: Hosting) => `${entity.city}, ${entity.country}`,
    getCategory: (entity: Hosting) => entity.hostingType,
    getStars: (entity: Hosting) => entity.stars || 0,
  },
  flight: {
    noItemsMessage: "Aucun vol trouvé",
    getTitle: (entity: Flight) => {
      const departure =
        entity.departureCity || entity.departureLocation || "Départ";
      const arrival = entity.arrivalCity || entity.arrivalLocation || "Arrivée";
      return `${departure} → ${arrival}`;
    },
    getLocation: (entity: Flight) => {
      const depDate = entity.departureDate
        ? new Date(entity.departureDate).toLocaleDateString()
        : "";
      const arrDate = entity.arrivalDate
        ? new Date(entity.arrivalDate).toLocaleDateString()
        : "";
      return depDate && arrDate ? `${depDate} - ${arrDate}` : entity.reference;
    },
    getCategory: (entity: Flight) =>
      entity.transportCompany || entity.transportNumber || "Vol",
    getStars: () => 0, // Flights don't have stars
  },
} as const;

export default function EntityList({
  entities,
  isLoading,
  onSelectEntity,
  selectedEntityId,
  entityType,
}: EntityListProps) {
  const config = ENTITY_CONFIGS[entityType];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-700"></div>
      </div>
    );
  }

  if (entities.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500">{config.noItemsMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto max-h-[500px]">
      <ul className="divide-y divide-gray-200">
        {entities.map((entity) => {
          const stars = config.getStars(entity as never);

          return (
            <li key={entity.id}>
              <button
                onClick={() => onSelectEntity(entity)}
                className={`w-full flex items-start p-3 hover:bg-gray-50 ${
                  selectedEntityId === entity.id
                    ? "bg-teal-50 border-l-4 border-teal-600"
                    : ""
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-gray-900 text-left">
                    {config.getTitle(entity as never)}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 text-left">
                    {config.getLocation(entity as never)}
                  </div>
                  <div className="mt-1 flex items-center text-left">
                    <span className="text-xs text-gray-500 mr-2">
                      {config.getCategory(entity as never)}
                    </span>
                    {stars > 0 && (
                      <div className="flex">
                        {Array.from({ length: stars }).map((_, index) => (
                          <svg
                            key={index}
                            className="h-3 w-3 text-yellow-400"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 15.585l-7.0225 4.063 1.3425-7.835-5.68-5.535 7.8525-1.14L10 0.75l3.5075 7.388 7.8525 1.14-5.68 5.535 1.3425 7.835z"
                              clipRule="evenodd"
                            />
                          </svg>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
