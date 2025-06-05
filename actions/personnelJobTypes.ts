"use server";

import { personnelJobTypesService } from "@/services/settings/personnelJobTypesService";
import { logger } from "@/utils/logger";
import { revalidatePath } from "next/cache";
import { SettingValue_personnelJobTypes } from "@prisma/client";

export async function getPersonnelJobTypes(): Promise<
  SettingValue_personnelJobTypes[]
> {
  try {
    return await personnelJobTypesService.getAll();
  } catch (error) {
    logger({
      message: "Failed to fetch personnel job types",
      context: error,
    }).error();
    throw new Error("Failed to fetch personnel job types");
  }
}

export async function createPersonnelJobType(
  key: string
): Promise<SettingValue_personnelJobTypes> {
  try {
    const result = await personnelJobTypesService.create(key);
    revalidatePath("/admin/personnel-job-types");
    return result;
  } catch (error) {
    logger({
      message: "Failed to create personnel job type",
      context: error,
    }).error();
    throw new Error(
      error instanceof Error
        ? error.message
        : "Failed to create personnel job type"
    );
  }
}

export async function updatePersonnelJobType(
  id: string,
  key: string
): Promise<SettingValue_personnelJobTypes> {
  try {
    const result = await personnelJobTypesService.update(id, key);
    revalidatePath("/admin/personnel-job-types");
    return result;
  } catch (error) {
    logger({
      message: "Failed to update personnel job type",
      context: error,
    }).error();
    throw new Error(
      error instanceof Error
        ? error.message
        : "Failed to update personnel job type"
    );
  }
}

export async function deletePersonnelJobType(id: string): Promise<void> {
  try {
    await personnelJobTypesService.delete(id);
    revalidatePath("/admin/personnel-job-types");
  } catch (error) {
    logger({
      message: "Failed to delete personnel job type",
      context: error,
    }).error();
    throw new Error("Failed to delete personnel job type");
  }
}
