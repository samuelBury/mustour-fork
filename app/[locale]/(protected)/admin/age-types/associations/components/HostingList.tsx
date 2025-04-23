"use client";

import { Hosting } from "@/types/hosting-age-types";

interface HostingListProps {
  hostings: Hosting[];
  isLoading: boolean;
  onSelectHosting: (hosting: Hosting) => void;
  selectedHostingId: string | null;
}

export default function HostingList({
  hostings,
  isLoading,
  onSelectHosting,
  selectedHostingId,
}: HostingListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-700"></div>
      </div>
    );
  }

  if (hostings.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500">Aucun hébergement trouvé</p>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto max-h-[500px]">
      <ul className="divide-y divide-gray-200">
        {hostings.map((hosting) => (
          <li key={hosting.id}>
            <button
              onClick={() => onSelectHosting(hosting)}
              className={`w-full flex items-start p-3 hover:bg-gray-50 ${
                selectedHostingId === hosting.id
                  ? "bg-teal-50 border-l-4 border-teal-600"
                  : ""
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-gray-900 text-left">
                  {hosting.title}
                </div>
                <div className="mt-1 text-xs text-gray-500 text-left">
                  {hosting.city}, {hosting.country}
                </div>
                <div className="mt-1 flex items-center text-left">
                  <span className="text-xs text-gray-500 mr-2">
                    {hosting.hostingType}
                  </span>
                  <div className="flex">
                    {Array.from({ length: hosting.stars }).map((_, index) => (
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
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
