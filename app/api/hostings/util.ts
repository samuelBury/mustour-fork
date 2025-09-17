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
    if (key !== "photo" && key !== "tripId") {
      if (
        key === "variousInfos" ||
        key === "distances" ||
        key === "salles" ||
        key === "activities" ||
        key === "restaurants" ||
        key === "personnel"
      ) {
        try {
          data[key] = JSON.parse(value.toString());
        } catch (error) {
          console.error(`Error parsing ${key}:`, error);
          data[key] = [];
        }
      } else if (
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
    if (key === "parking") {
      data[key] = value === "true" ? true : false;
    }
  });

  // Récupérer la photo séparément
  const photo = formData.get("photo") as File | null;

  // Récupérer le tripId séparément
  const tripId = formData.get("tripId") as string | null;

  return { data, photo, tripId };
};
