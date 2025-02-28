import { PrismaClient } from "@prisma/client";
import { DistanceRepository } from "../interfaces/distanceRepository";
import { logger } from "@/utils/logger";

export class PrismaDistanceRepository implements DistanceRepository {
  constructor(private prisma: PrismaClient) {}

  async deleteByHostingId(hostingId: string): Promise<void> {
    try {
      await this.prisma.distance.deleteMany({
        where: { hostingId },
      });
    } catch (error) {
      logger({
        message: "Error in delete By HostingId Distance:",
        context: error,
      }).error();
      throw error;
    }
  }

  async createMany(
    hostingId: string,
    data: Array<{
      place: string;
      distance: string;
      hours: string;
      minutes: string;
    }>
  ): Promise<void> {
    try {
      if (!Array.isArray(data)) {
        logger({
          message: "Data is not an array in createMany Distance",
          context: { data },
        }).error();
        throw new Error("Data must be an array");
      }

      await Promise.all(
        data.map((item) =>
          this.prisma.distance.create({
            data: {
              place: item.place,
              distance: item.distance,
              hours: item.hours,
              minutes: item.minutes,
              hostingId,
            },
          })
        )
      );
    } catch (error) {
      logger({
        message: "Error in createMany Distance:",
        context: error,
      }).error();
      throw error;
    }
  }

  async upsertOrDelete(
    hostingId: string,
    data: Array<{
      place: string;
      distance: string;
      hours: string;
      minutes: string;
      dbId?: string;
      toDelete?: boolean;
    }>
  ): Promise<void> {
    try {
      if (!Array.isArray(data)) {
        logger({
          message: "Data is not an array in upsert Distance",
          context: { data },
        }).error();
        throw new Error("Data must be an array");
      }

      await Promise.all(
        data.map((item) => {
          if (item.dbId) {
            if (item.toDelete) {
              return this.prisma.distance.delete({
                where: { id: item.dbId },
              });
            }
            return this.prisma.distance.upsert({
              where: {
                id: item.dbId,
              },
              update: {
                distance: item.distance,
                place: item.place,
                hours: item.hours,
                minutes: item.minutes,
              },
              create: {
                hostingId,
                place: item.place,
                distance: item.distance,
                hours: item.hours,
                minutes: item.minutes,
              },
            });
          } else {
            return this.prisma.distance.create({
              data: {
                hosting: {
                  connect: {
                    id: hostingId,
                  },
                },
                place: item.place,
                distance: item.distance,
                hours: item.hours,
                minutes: item.minutes,
              },
            });
          }
        })
      );
    } catch (error) {
      logger({
        message: "Error in upsert Distance:",
        context: error,
      }).error();
      throw error;
    }
  }
}
