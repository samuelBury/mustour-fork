export const formDataToObject = async (request: Request) => {
  const formData = await request.formData();
  const data: Record<string, any> = {};

  const isAPhone = (value: string) => {
    return (
      value.includes("phone") ||
      value.includes("tel") ||
      value.includes("mobile") ||
      value.includes("fax")
    );
  };

  formData.forEach((value, key) => {
    if (key !== "photo") {
      // Vérifier si la valeur est un nombre valide et la convertir
      if (
        typeof value === "string" &&
        !isAPhone(key) &&
        !isNaN(Number(value)) &&
        value.trim() !== ""
      ) {
        data[key] = Number(value);
      } else {
        data[key] = value;
      }
    }
  });

  // Récupérer la photo séparément
  const photo = formData.get("photo") as File | null;

  return { data, photo };
};
