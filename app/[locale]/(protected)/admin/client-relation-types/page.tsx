import { validateSession } from "@/lib/lucia";
import { clientRelationTypeService } from "@/services/clientRelationTypeService";
import ClientRelationTypesForm from "./form";

const ClientRelationTypesPage = async () => {
  const { user } = await validateSession();

  if (!user.organizationId) {
    throw new Error("Organization ID not found");
  }

  const relationTypes = await clientRelationTypeService.getAllByOrganization(
    user.organizationId
  );

  return (
    <div>
      <h1 className="text-2xl font-bold">Types de relation client</h1>
      <p className="text-gray-600 mb-6">
        Gérez les types de relation disponibles pour les clients adjoints.
      </p>
      <ClientRelationTypesForm
        initialRelationTypes={relationTypes}
        organizationId={user.organizationId}
      />
    </div>
  );
};

export default ClientRelationTypesPage;
