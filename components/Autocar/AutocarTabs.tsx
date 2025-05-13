"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PlaneTakeoff, Building2, Users, Eye } from "lucide-react";

import AgencySeatsTab from "@/components/Autocar/AgencySeatsTab";
import { AutocarWithMaxBaggageWeight } from "@/types/autocar";
import AutocarForm from "./CreateAutocar";
import AutocarAgenciesTab from "./AutocarAgenciesTab";

interface AutocarTabsProps {
  autocar: AutocarWithMaxBaggageWeight;
  onSubmit: (data: any, documentsToDelete: string[]) => Promise<any>;
  isEdit?: boolean;
}

export default function AutocarTabs({
  autocar,
  onSubmit,
  isEdit = true,
}: AutocarTabsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "details";

  const handleTabChange = (tab: string) => {
    router.push(`?tab=${tab}`);
  };

  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden">
      <div className="border-b">
        <div className="flex">
          <button
            onClick={() => handleTabChange("details")}
            className={`flex items-center gap-2 py-3 px-6 border-b-2 ${
              activeTab === "details"
                ? "border-teal-600 text-teal-600"
                : "border-transparent hover:text-teal-600"
            }`}
          >
            <PlaneTakeoff className="h-5 w-5" />
            <span>Détails du transport</span>
          </button>

          <button
            onClick={() => handleTabChange("agencies")}
            className={`flex items-center gap-2 py-3 px-6 border-b-2 ${
              activeTab === "agencies"
                ? "border-teal-600 text-teal-600"
                : "border-transparent hover:text-teal-600"
            }`}
          >
            <Building2 className="h-5 w-5" />
            <span>Agences de voyage</span>
          </button>

          <button
            onClick={() => handleTabChange("clients")}
            className={`flex items-center gap-2 py-3 px-6 border-b-2 ${
              activeTab === "clients"
                ? "border-teal-600 text-teal-600"
                : "border-transparent hover:text-teal-600"
            }`}
          >
            <Users className="h-5 w-5" />
            <span>Clients</span>
          </button>

          <button
            onClick={() => handleTabChange("agencySeats")}
            className={`flex items-center gap-2 py-3 px-6 border-b-2 ${
              activeTab === "agencySeats"
                ? "border-teal-600 text-teal-600"
                : "border-transparent hover:text-teal-600"
            }`}
          >
            <Eye className="h-5 w-5" />
            <span>Sièges par Agences</span>
          </button>
        </div>
      </div>

      <div className="p-6">
        {activeTab === "details" && (
          <AutocarForm
            initialData={autocar}
            onSubmit={onSubmit}
            isEdit={isEdit}
          />
        )}

        {activeTab === "agencies" && (
          <AutocarAgenciesTab
            autocar={autocar}
            seatPurchases={autocar.seatPurchases}
            initialAgencies={autocar.autocarAgencies}
          />
        )}

        {activeTab === "clients" && (
          <div className="text-center py-8">
            <Users className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h2 className="text-xl font-bold text-gray-700 mb-2">
              Gestion des clients
            </h2>
            <p className="text-gray-600">
              Cette fonctionnalité sera bientôt disponible. Pour l'instant, les
              clients sont gérés par les agences.
            </p>
          </div>
        )}

        {activeTab === "agencySeats" && (
          <AgencySeatsTab
            seatPurchases={autocar.seatPurchases}
            agencies={autocar.autocarAgencies}
          />
        )}
      </div>
    </div>
  );
}
