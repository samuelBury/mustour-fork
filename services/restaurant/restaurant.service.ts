import { MutationManager } from "@/lib/database/mutation-manager";
import { db } from "@/lib/database/db";

interface RestaurantData {
  id?: string;
  dbId?: string;
  name: string;
  description?: string;
  numberOfRooms?: string;
  numberOfPersons?: string;
  rooms?: Array<{
    id?: string;
    name: string;
    dbId?: string;
    toDelete?: boolean;
  }>;
  toDelete?: boolean;
}

interface MutationDelete {
  tableName: "Restaurant";
  operation: "delete";
  where: { id: string };
}

interface MutationUpdate {
  tableName: "Restaurant";
  operation: "update";
  where: { id: string };
  data: {
    name: string;
    description: string | null;
    numberOfRooms: string | null;
    numberOfPersons: string | null;
  };
}

interface MutationCreate {
  tableName: "Restaurant";
  operation: "create";
  data: {
    name: string;
    description: string | null;
    numberOfRooms: string | null;
    numberOfPersons: string | null;
    hosting: {
      connect: { id: string };
    };
    rooms?: {
      create: Array<{
        name: string;
      }>;
    };
  };
}

interface RoomMutationDelete {
  tableName: "RestaurantRoom";
  operation: "delete";
  where: { id: string };
}

interface RoomMutationCreate {
  tableName: "RestaurantRoom";
  operation: "create";
  data: {
    name: string;
    restaurant: {
      connect: { id: string };
    };
  };
}

interface RoomMutationUpdate {
  tableName: "RestaurantRoom";
  operation: "update";
  where: { id: string };
  data: {
    name: string;
  };
}

type RestaurantMutation =
  | MutationDelete
  | MutationUpdate
  | MutationCreate
  | RoomMutationDelete
  | RoomMutationCreate
  | RoomMutationUpdate;

export class RestaurantService {
  private mutationManager: MutationManager;

  constructor() {
    this.mutationManager = new MutationManager(db);
  }

  async upsertOrDelete(
    hostingId: string,
    restaurants: RestaurantData[]
  ): Promise<void> {
    const toDelete = restaurants.filter(
      (restaurant) => restaurant.toDelete && restaurant.dbId
    );
    const toUpsert = restaurants.filter((restaurant) => !restaurant.toDelete);

    const mutations: RestaurantMutation[] = [];

    // Supprimer les restaurants marqués pour suppression
    for (const restaurant of toDelete) {
      mutations.push({
        tableName: "Restaurant",
        operation: "delete",
        where: { id: restaurant.dbId! },
      });
    }

    // Créer ou mettre à jour les restaurants
    for (const restaurant of toUpsert) {
      if (restaurant.dbId) {
        // Mise à jour
        mutations.push({
          tableName: "Restaurant",
          operation: "update",
          where: { id: restaurant.dbId },
          data: {
            name: restaurant.name,
            description: restaurant.description || null,
            numberOfRooms: restaurant.numberOfRooms || null,
            numberOfPersons: restaurant.numberOfPersons || null,
          },
        });

        console.log("restaurant", restaurant.rooms);

        // Gérer les salles du restaurant
        if (restaurant.rooms) {
          // Supprimer les salles marquées pour suppression
          const roomsToDelete = restaurant.rooms.filter(
            (room) => room.toDelete && room.dbId
          );
          for (const room of roomsToDelete) {
            mutations.push({
              tableName: "RestaurantRoom",
              operation: "delete",
              where: { id: room.dbId! },
            });
          }

          // Mettre à jour les salles existantes
          const roomsToUpdate = restaurant.rooms.filter(
            (room) => !room.toDelete && room.dbId
          );

          for (const room of roomsToUpdate) {
            mutations.push({
              tableName: "RestaurantRoom",
              operation: "update",
              where: { id: room.dbId! },
              data: {
                name: room.name.trim(),
              },
            });
          }

          // Créer les nouvelles salles
          const newRooms = restaurant.rooms.filter(
            (room) => !room.toDelete && !room.dbId && room.name.trim()
          );
          for (const room of newRooms) {
            mutations.push({
              tableName: "RestaurantRoom",
              operation: "create",
              data: {
                name: room.name.trim(),
                restaurant: {
                  connect: { id: restaurant.dbId },
                },
              },
            });
          }
        }
      } else {
        // Création avec salles
        const roomsData =
          restaurant.rooms?.filter(
            (room) => !room.toDelete && room.name.trim()
          ) || [];

        mutations.push({
          tableName: "Restaurant",
          operation: "create",
          data: {
            name: restaurant.name,
            description: restaurant.description || null,
            numberOfRooms: restaurant.numberOfRooms || null,
            numberOfPersons: restaurant.numberOfPersons || null,
            hosting: {
              connect: { id: hostingId },
            },
            ...(roomsData.length > 0 && {
              rooms: {
                create: roomsData.map((room) => ({
                  name: room.name.trim(),
                })),
              },
            }),
          },
        });
      }
    }

    if (mutations.length > 0) {
      console.log("mutations", mutations);
      await this.mutationManager.executeTransaction(mutations);
    }
  }
}

export const restaurantService = new RestaurantService();
