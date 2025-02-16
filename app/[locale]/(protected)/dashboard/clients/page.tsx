import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { db } from "@/lib/database/db";
import Link from "next/link";
const ClientsPage = async () => {
  const { user } = await validateSession();
  if (!user) {
    redirect("/login");
  }

  const clients = await db.client.findMany({
    include: {
      payers: {
        include: {
          payer: true,
        },
      },
      paying_for: {
        include: {
          client: true,
        },
      },
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Clients</h1>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Nom
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Téléphone
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Ville
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Clients adjoints
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {clients.map((client) => (
              <tr key={client.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  {client.civility} {client.firstName} {client.lastName}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {client.email || "-"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {client.phone || "-"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{client.city}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {client.paying_for.length}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Link href={`/dashboard/clients/${client.id}`}>
                    <button className="text-indigo-600 hover:text-indigo-900">
                      Voir
                    </button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ClientsPage;
