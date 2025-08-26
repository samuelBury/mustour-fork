import { db } from "@/lib/database/db";
import { Personnel } from "@/types/hosting";
import { logger } from "@/utils/logger";

export interface PersonnelService {
  upsertOrDelete(hostingId: string, personnels: Personnel[]): Promise<void>;
  findByHostingId(hostingId: string): Promise<Personnel[]>;
}

class PersonnelServiceImpl implements PersonnelService {
  async findByHostingId(hostingId: string): Promise<Personnel[]> {
    try {
      const result = await db.personnel.findMany({
        where: { hostingId },
        orderBy: { createdAt: "asc" },
      });

      return result.map((p) => ({
        id: p.id,
        name: p.name,
        role: p.role,
        email: p.email || undefined,
        phone: p.phone || undefined,
        dbId: p.id,
        toDelete: false,
      }));
    } catch (error) {
      logger({
        message: "Error fetching personnel",
        context: {
          hostingId,
          error: error instanceof Error ? error.message : String(error),
        },
      }).error();
      throw error;
    }
  }

  async upsertOrDelete(
    hostingId: string,
    personnels: Personnel[] = []
  ): Promise<void> {
    try {
      await db.$transaction(async (tx) => {
        // Traiter les suppressions
        const toDelete = personnels.filter((p) => p.toDelete && p.dbId);
        if (toDelete.length > 0) {
          const idsToDelete = toDelete.map((p) => p.dbId!);
          await tx.personnel.deleteMany({
            where: {
              id: { in: idsToDelete },
              hostingId,
            },
          });
        }

        // Traiter les mises à jour et créations
        const toUpsert = personnels.filter((p) => !p.toDelete);
        for (const personnel of toUpsert) {
          if (personnel.dbId) {
            // Mise à jour
            await tx.personnel.update({
              where: { id: personnel.dbId },
              data: {
                name: personnel.name,
                role: personnel.role,
                email: personnel.email || null,
                phone: personnel.phone || null,
              },
            });
          } else if (personnel.name && personnel.role) {
            // Création
            await tx.personnel.create({
              data: {
                name: personnel.name,
                role: personnel.role,
                email: personnel.email || null,
                phone: personnel.phone || null,
                hostingId,
              },
            });
          }
        }
      });
    } catch (error) {
      logger({
        message: "Error in personnel upsertOrDelete",
        context: { hostingId, personnels, error },
      }).error();
      throw error;
    }
  }
}

export const personnelService = new PersonnelServiceImpl();
