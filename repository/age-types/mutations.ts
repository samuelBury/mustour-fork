import { db } from "@/lib/database/db";

export const createAgeType = async (data: {
  label: string;
  minAge: number;
  maxAge: number;
  isActive: boolean;
}) => {
  return db.ageType.create({
    data,
  });
};

export const updateAgeType = async (
  id: string,
  data: {
    label?: string;
    minAge?: number;
    maxAge?: number;
    isActive?: boolean;
  }
) => {
  return db.ageType.update({
    where: { id },
    data,
  });
};

export const toggleAgeTypeStatus = async (id: string, isActive: boolean) => {
  return db.ageType.update({
    where: { id },
    data: { isActive },
  });
};
