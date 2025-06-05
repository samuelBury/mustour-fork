import { validateSession } from "@/lib/lucia";
import { mutationManager } from "@/lib/database/mutation-manager";
import { db } from "@/lib/database/db";
import { logger } from "@/utils/logger";

export class PersonnelJobTypesService {
  async getAll() {
    const { user } = await validateSession();

    if (!user) {
      throw new Error("Unauthorized");
    }

    try {
      // @ts-ignore - Le modèle existe mais TypeScript ne le reconnait pas encore
      const jobTypes = await db.settingValue_personnelJobTypes.findMany({
        where: {
          settings: {
            organizationId: user.organizationId,
            key: "personnelJobTypes",
          },
        },
        orderBy: {
          key: "asc",
        },
      });

      return jobTypes;
    } catch (error) {
      logger({
        message: "Failed to fetch personnel job types",
        context: error,
      }).error();
      throw error;
    }
  }

  async create(key: string) {
    const { user } = await validateSession();

    if (!user) {
      throw new Error("Unauthorized");
    }

    if (!key || !key.trim()) {
      throw new Error("Le nom du métier est requis");
    }

    try {
      // Créer ou récupérer les settings
      const settings = await mutationManager.execute({
        tableName: "Settings",
        operation: "upsert",
        where: {
          organizationId_key: {
            organizationId: user.organizationId,
            key: "personnelJobTypes",
          },
        },
        create: {
          key: "personnelJobTypes",
          // @ts-ignore
          organizationId: user.organizationId,
        },
        update: {},
      });

      // @ts-ignore
      const newJobType = await mutationManager.execute({
        // @ts-ignore
        tableName: "SettingValue_personnelJobTypes",
        operation: "create",
        data: {
          key: key.trim(),
          // @ts-ignore
          settingsId: settings.id,
        },
      });

      return newJobType;
    } catch (error) {
      logger({
        message: "Failed to create personnel job type",
        context: error,
      }).error();
      throw error;
    }
  }

  async update(id: string, key: string) {
    const { user } = await validateSession();

    if (!user) {
      throw new Error("Unauthorized");
    }

    if (!key || !key.trim()) {
      throw new Error("Le nom du métier ne peut pas être vide");
    }

    try {
      // @ts-ignore
      const updatedJobType = await mutationManager.execute({
        // @ts-ignore
        tableName: "SettingValue_personnelJobTypes",
        operation: "update",
        where: { id },
        data: { key: key.trim() },
      });

      return updatedJobType;
    } catch (error) {
      logger({
        message: "Failed to update personnel job type",
        context: error,
      }).error();
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    const { user } = await validateSession();

    if (!user) {
      throw new Error("Unauthorized");
    }

    try {
      // @ts-ignore
      await mutationManager.execute({
        // @ts-ignore
        tableName: "SettingValue_personnelJobTypes",
        operation: "delete",
        where: { id },
      });
    } catch (error) {
      logger({
        message: "Failed to delete personnel job type",
        context: error,
      }).error();
      throw error;
    }
  }
}

export const personnelJobTypesService = new PersonnelJobTypesService();
