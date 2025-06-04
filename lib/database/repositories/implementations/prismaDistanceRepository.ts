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
      lat?: number | null;
      lng?: number | null;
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
              lat: item.lat,
              lng: item.lng,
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
      lat?: number | null;
      lng?: number | null;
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
        data.map((item, index) => {
          if (item.dbId) {
            if (item.toDelete) {
              return this.prisma.distance.delete({
                where: { id: item.dbId },
              });
            }
            const updateData = {
              distance: item.distance,
              place: item.place,
              hours: item.hours,
              minutes: item.minutes,
              lat: item.lat,
              lng: item.lng,
            };

            return this.prisma.distance.upsert({
              where: {
                id: item.dbId,
              },
              update: updateData,
              create: {
                hostingId,
                place: item.place,
                distance: item.distance,
                hours: item.hours,
                minutes: item.minutes,
                lat: item.lat,
                lng: item.lng,
              },
            });
          } else {
            const createData = {
              hosting: {
                connect: {
                  id: hostingId,
                },
              },
              place: item.place,
              distance: item.distance,
              hours: item.hours,
              minutes: item.minutes,
              lat: item.lat,
              lng: item.lng,
            };

            return this.prisma.distance.create({
              data: createData,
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
