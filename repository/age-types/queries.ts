import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

export const getAllAgeTypes = async () => {
  const user = await getCurrentUser();
  const { organizationId } = user;
  return db.ageType.findMany({
    where: { organizationId },
    orderBy: {
      minAge: "desc",
    },
  });
};

export const getAgeTypeById = async (id: string) => {
  const user = await getCurrentUser();
  const { organizationId } = user;
  return db.ageType.findUnique({
    where: { id, organizationId },
  });
};

export const getAllActiveAgeTypes = async () => {
  const user = await getCurrentUser();
  const { organizationId } = user;
  return db.ageType.findMany({
    where: { isActive: true, organizationId },
    orderBy: {
      minAge: "asc",
    },
  });
};
