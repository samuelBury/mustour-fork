import { db } from "@/lib/database/db";

export const createAgeType = async (data: {
  baseType: string;
  label: string;
  minAge: number;
  maxAge: number;
  includeAgeRange: boolean;
  isActive: boolean;
}) => {
  return db.ageType.create({
    data,
  });
};

export const updateAgeType = async (
  id: string,
  data: {
    baseType?: string;
    label?: string;
    minAge?: number;
    maxAge?: number;
    includeAgeRange?: boolean;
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
