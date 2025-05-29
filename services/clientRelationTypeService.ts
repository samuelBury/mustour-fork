import { mutationManager } from "@/lib/database/mutation-manager";
import { db } from "@/lib/database/db";

export interface ClientRelationTypeData {
  label: string;
  value: string;
}

export class ClientRelationTypeService {
  private async getOrCreateSettings(organizationId: string) {
    let settings = await db.settings.findFirst({
      where: {
        organizationId,
        key: "clientRelationTypes",
      },
    });

    if (!settings) {
      settings = await db.settings.create({
        data: {
          organizationId,
          key: "clientRelationTypes",
        },
      });
    }

    return settings;
  }

  async getAllByOrganization(organizationId: string) {
    const settings = await this.getOrCreateSettings(organizationId);

    return await db.clientRelationType.findMany({
      where: { settingsId: settings.id },
      orderBy: { label: "asc" },
    });
  }

  async getActiveByOrganization(organizationId: string) {
    return await this.getAllByOrganization(organizationId);
  }

  async create(data: ClientRelationTypeData, organizationId: string) {
    const settings = await this.getOrCreateSettings(organizationId);

    return await mutationManager.execute({
      tableName: "ClientRelationType",
      operation: "create",
      data: {
        ...data,
        settings: {
          connect: { id: settings.id },
        },
      },
    });
  }

  async update(id: string, data: Partial<ClientRelationTypeData>) {
    return await mutationManager.execute({
      tableName: "ClientRelationType",
      operation: "update",
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return await mutationManager.execute({
      tableName: "ClientRelationType",
      operation: "delete",
      where: { id },
    });
  }

  async initializeDefaultTypes(organizationId: string) {
    const defaultTypes = [
      { label: "Famille", value: "famille" },
      { label: "Ami", value: "ami" },
      { label: "Collègue", value: "collegue" },
      { label: "Autre", value: "autre" },
    ];

    const existingTypes = await this.getAllByOrganization(organizationId);

    if (existingTypes.length === 0) {
      const createPromises = defaultTypes.map((type) =>
        this.create(type, organizationId)
      );

      return await Promise.all(createPromises);
    }

    return existingTypes;
  }
}

export const clientRelationTypeService = new ClientRelationTypeService();
