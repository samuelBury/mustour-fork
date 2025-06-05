import PersonnelJobTypesForm from "./form";
import { getPersonnelJobTypes } from "@/actions/personnelJobTypes";

const PersonnelJobTypesPage = async () => {
  const initialJobTypes = await getPersonnelJobTypes();

  return (
    <div>
      <h1 className="text-2xl font-bold">Types de métiers du personnel</h1>
      <p className="text-gray-600 mb-4">
        Gérez les types de métiers disponibles pour le personnel de vos
        hébergements.
      </p>
      <PersonnelJobTypesForm initialJobTypes={initialJobTypes} />
    </div>
  );
};

export default PersonnelJobTypesPage;
