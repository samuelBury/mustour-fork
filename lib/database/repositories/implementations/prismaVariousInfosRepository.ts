import { PrismaClient } from "@prisma/client";
import { VariousInfosRepository } from "../interfaces/variousInfosRepository";
import { logger } from "@/utils/logger";

export class PrismaVariousInfosRepository implements VariousInfosRepository {
  constructor(private prisma: PrismaClient) {}

  async deleteByHostingId(hostingId: string): Promise<void> {
    try {
      await this.prisma.variousInfos.deleteMany({
        where: { hostingId },
      });
    } catch (error) {
      logger({
        message: "Error in deleteByHostingId VariousInfos:",
        context: error,
      }).error();
      throw error;
    }
  }

  async createMany(
    hostingId: string,
    data: Array<{ key: string; value: string }>
  ): Promise<void> {
    try {
      // Vérifier si data est un tableau
      if (!Array.isArray(data)) {
        logger({
          message: "Data is not an array in createMany VariousInfos",
          context: { data },
        }).error();
        throw new Error("Data must be an array");
      }

      // Créer les entrées une par une car createMany ne fonctionne pas avec les relations
      await Promise.all(
        data.map((item) =>
          this.prisma.variousInfos.create({
            data: {
              key: item.key,
              value: item.value,
              hostingId,
            },
          })
        )
      );
    } catch (error) {
      logger({
        message: "Error in createMany VariousInfos:",
        context: error,
      }).error();
      throw error;
    }
  }

  async upsertOrDelete(
    hostingId: string,
    data: Array<{
      key: string;
      value: string;
      dbId?: string;
      toDelete?: boolean;
    }>
  ): Promise<void> {
    try {
      if (!Array.isArray(data)) {
        logger({
          message: "Data is not an array in upsert VariousInfos",
          context: { data },
        }).error();
        throw new Error("Data must be an array");
      }

      await Promise.all(
        data.map((item) => {
          if (item.dbId) {
            if (item.toDelete) {
              console.log("delete", item.dbId);
              return this.prisma.variousInfos.delete({
                where: { id: item.dbId },
              });
            }
            return this.prisma.variousInfos.upsert({
              where: {
                hostingId_key: {
                  hostingId,
                  key: item.key,
                },
              },
              update: {
                value: item.value,
              },
              create: {
                hostingId,
                key: item.key,
                value: item.value,
              },
            });
          } else {
            return this.prisma.variousInfos.create({
              data: {
                hosting: {
                  connect: {
                    id: hostingId,
                  },
                },
                key: item.key,
                value: item.value,
              },
            });
          }
        })
      );
    } catch (error) {
      logger({
        message: "Error in upsert VariousInfos:",
        context: error,
      }).error();

      // Gestion spécifique des erreurs de duplication
      if (error.code === "P2002") {
        const duplicateInfo = {
          target: error.meta?.target,
          fields: Array.isArray(error.meta?.target)
            ? error.meta.target.join(", ")
            : error.meta?.target,
        };

        logger({
          message: "Duplication error in VariousInfos:",
          context: duplicateInfo,
        }).error();

        throw {
          type: "DUPLICATE_ERROR",
          message: "Une information avec cette clé existe déjà",
          details: duplicateInfo,
        };
      }

      throw error;
    }
  }
}
