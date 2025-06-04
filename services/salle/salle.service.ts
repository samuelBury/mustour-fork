import { MutationManager } from "@/lib/database/mutation-manager";
import { db } from "@/lib/database/db";

interface SalleData {
  id?: string;
  dbId?: string;
  name: string;
  description?: string;
  toDelete?: boolean;
}

interface MutationDelete {
  tableName: "Salle";
  operation: "delete";
  where: { id: string };
}

interface MutationUpdate {
  tableName: "Salle";
  operation: "update";
  where: { id: string };
  data: {
    name: string;
    description: string | null;
  };
}

interface MutationCreate {
  tableName: "Salle";
  operation: "create";
  data: {
    name: string;
    description: string | null;
    hosting: {
      connect: { id: string };
    };
  };
}

type SalleMutation = MutationDelete | MutationUpdate | MutationCreate;

export class SalleService {
  private mutationManager: MutationManager;

  constructor() {
    this.mutationManager = new MutationManager(db);
  }

  async upsertOrDelete(hostingId: string, salles: SalleData[]): Promise<void> {
    const toDelete = salles.filter((salle) => salle.toDelete && salle.dbId);
    const toUpsert = salles.filter((salle) => !salle.toDelete);

    const mutations: SalleMutation[] = [];

    // Supprimer les salles marquées pour suppression
    for (const salle of toDelete) {
      mutations.push({
        tableName: "Salle",
        operation: "delete",
        where: { id: salle.dbId! },
      });
    }

    // Créer ou mettre à jour les salles
    for (const salle of toUpsert) {
      if (salle.dbId) {
        // Mise à jour
        mutations.push({
          tableName: "Salle",
          operation: "update",
          where: { id: salle.dbId },
          data: {
            name: salle.name,
            description: salle.description || null,
          },
        });
      } else {
        // Création
        mutations.push({
          tableName: "Salle",
          operation: "create",
          data: {
            name: salle.name,
            description: salle.description || null,
            hosting: {
              connect: { id: hostingId },
            },
          },
        });
      }
    }

    if (mutations.length > 0) {
      await this.mutationManager.executeTransaction(mutations);
    }
  }
}

export const salleService = new SalleService();
