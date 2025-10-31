import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";

export const createAgeType = async (data: {
  baseType: string;
  label: string;
  minAge: number;
  maxAge: number;
  ageUnit?: "YEARS" | "MONTHS";
  includeAgeRange: boolean;
  isActive: boolean;
  isGlobalForHostings?: boolean;
  isGlobalForFlights?: boolean;
  iconPath?: string;
  outsideParentRoom?: boolean;
  isSingleRoom?: boolean;
  maxAgeDeltaInMonths?: number | null;
}) => {
  const user = await getCurrentUser();
  const { organizationId } = user;
  return db.ageType.create({
    data: {
      ...data,
      organization: {
        connect: {
          id: organizationId,
        },
      },
    },
  });
};

export const updateAgeType = async (
  id: string,
  data: {
    baseType?: string;
    label?: string;
    minAge?: number;
    maxAge?: number;
    ageUnit?: "YEARS" | "MONTHS";
    includeAgeRange?: boolean;
    isActive?: boolean;
    isGlobalForHostings?: boolean;
    isGlobalForFlights?: boolean;
    iconPath?: string;
    outsideParentRoom?: boolean;
    isSingleRoom?: boolean;
    maxAgeDeltaInMonths?: number | null;
  }
) => {
  const user = await getCurrentUser();
  const { organizationId } = user;
  return db.ageType.update({
    where: { id },
    data: {
      ...data,
      organization: {
        connect: {
          id: organizationId,
        },
      },
    },
  });
};

export const toggleAgeTypeStatus = async (id: string, isActive: boolean) => {
  return db.ageType.update({
    where: { id },
    data: { isActive },
  });
};

export const deleteAgeType = async (id: string) => {
  return db.ageType.delete({
    where: { id },
  });
};
