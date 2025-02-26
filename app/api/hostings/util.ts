// Fonction pour extraire les données du formulaire
export const formDataToObject = async (request: Request) => {
  const formData = await request.formData();
  const data: Record<string, string | File | null> = {};

  formData.forEach((value, key) => {
    if (key !== "photo") {
      data[key] = value;
    }
  });

  // Récupérer la photo séparément
  const photo = formData.get("photo") as File | null;

  return { data, photo };
};
