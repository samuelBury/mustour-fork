import { db } from "@/lib/database/db";

export const getAllAgeTypes = async () => {
  return db.ageType.findMany({
    orderBy: {
      minAge: "asc",
    },
  });
};

export const getAgeTypeById = async (id: string) => {
  return db.ageType.findUnique({
    where: { id },
  });
};

export const getAllActiveAgeTypes = async () => {
  return db.ageType.findMany({
    where: { isActive: true },
    orderBy: {
      minAge: "asc",
    },
  });
};
