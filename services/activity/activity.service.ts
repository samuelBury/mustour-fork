import { MutationManager } from "@/lib/database/mutation-manager";
import { db } from "@/lib/database/db";

interface ActivityData {
  id?: string;
  dbId?: string;
  name: string;
  description?: string;
  category: "inside" | "outside";
  lat?: number;
  lng?: number;
  distanceKm?: string;
  durationMinutes?: string;
  toDelete?: boolean;
}

interface MutationDelete {
  tableName: "Activity";
  operation: "delete";
  where: { id: string };
}

interface MutationUpdate {
  tableName: "Activity";
  operation: "update";
  where: { id: string };
  data: {
    name: string;
    description: string | null;
    category: string;
    latitude: number | null;
    longitude: number | null;
    distanceKm: string | null;
    durationMinutes: string | null;
  };
}

interface MutationCreate {
  tableName: "Activity";
  operation: "create";
  data: {
    name: string;
    description: string | null;
    category: string;
    latitude: number | null;
    longitude: number | null;
    distanceKm: string | null;
    durationMinutes: string | null;
    hosting: {
      connect: { id: string };
    };
  };
}

type ActivityMutation = MutationDelete | MutationUpdate | MutationCreate;

export class ActivityService {
  private mutationManager: MutationManager;

  constructor() {
    this.mutationManager = new MutationManager(db);
  }

  async upsertOrDelete(
    hostingId: string,
    activities: ActivityData[]
  ): Promise<void> {
    const toDelete = activities.filter(
      (activity) => activity.toDelete && activity.dbId
    );
    const toUpsert = activities.filter((activity) => !activity.toDelete);

    const mutations: ActivityMutation[] = [];

    // Supprimer les activités marquées pour suppression
    for (const activity of toDelete) {
      mutations.push({
        tableName: "Activity",
        operation: "delete",
        where: { id: activity.dbId! },
      });
    }

    // Créer ou mettre à jour les activités
    for (const activity of toUpsert) {
      if (activity.dbId) {
        // Mise à jour
        mutations.push({
          tableName: "Activity",
          operation: "update",
          where: { id: activity.dbId },
          data: {
            name: activity.name,
            description: activity.description || null,
            category: activity.category,
            latitude: activity.lat || null,
            longitude: activity.lng || null,
            distanceKm: activity.distanceKm || null,
            durationMinutes: activity.durationMinutes || null,
          },
        });
      } else {
        // Création
        mutations.push({
          tableName: "Activity",
          operation: "create",
          data: {
            name: activity.name,
            description: activity.description || null,
            category: activity.category,
            latitude: activity.lat || null,
            longitude: activity.lng || null,
            distanceKm: activity.distanceKm || null,
            durationMinutes: activity.durationMinutes || null,
            hosting: {
              connect: { id: hostingId },
            },
          },
        });
      }
    }

    if (mutations.length > 0) {
      await this.mutationManager.executeTransaction(mutations as any);
    }
  }
}

export const activityService = new ActivityService();
