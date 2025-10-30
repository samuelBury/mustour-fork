import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { FEATURES } from "@/app/constants/data";
import { getUserFeatures } from "@/actions/user-features";
import { db } from "@/lib/database/db";

export default async function AgencyFlightsPage() {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  // Récupération des features de l'utilisateur
  const { features } = await getUserFeatures();

  // Vérifier si l'utilisateur a accès à cette fonctionnalité
  if (!features.includes(FEATURES.AGENCY_FLIGHT_ACCESS)) {
    redirect("/dashboard");
  }

  // Récupérer les agences liées à l'organisation de l'utilisateur
  const userAgencies = await db.flightAgency.findMany({
    where: {
      organizationId: user.organizationId,
    },
    include: {
      flight: {
        include: {
          transportClasses: true,
        },
      },
    },
  });

  if (userAgencies.length === 0) {
    return (
      <div className="container px-4 py-8 mx-auto">
        <h1 className="mb-6 text-2xl font-bold">Vols de mon agence</h1>
        <div className="p-6 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
          <p>Aucune agence de voyage n'est associée à votre organisation.</p>
          <p className="mt-2">
            Contactez votre administrateur pour plus d'informations.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container px-4 py-8 mx-auto">
      <h1 className="mb-6 text-2xl font-bold">Vols de mon agence</h1>

      {userAgencies.map((agency) => (
        <div key={agency.id} className="mb-8">
          <h2 className="mb-4 text-xl font-semibold">{agency.agencyName}</h2>

          {!agency.flight ? (
            <p className="p-4 bg-gray-100 dark:bg-gray-800 rounded">
              Aucun vol disponible pour cette agence.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-md">
                <thead className="bg-gray-100 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Référence
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Date de départ
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Départ
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Arrivée
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Classes
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Places
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium">
                        {agency.flight.reference}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        {agency.flight.departureDate
                          ? new Date(
                              agency.flight.departureDate
                            ).toLocaleDateString()
                          : "Non définie"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        {agency.flight.departureCity || "N/A"},{" "}
                        {agency.flight.departureCountry || "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        {agency.flight.arrivalCity || "N/A"},{" "}
                        {agency.flight.arrivalCountry || "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        {agency.flight.transportClasses
                          .map((fc) => fc.name)
                          .filter(Boolean)
                          .join(", ") || "N/A"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium">
                        {agency.totalSeats}/{agency.flight.totalSeats || 0}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
