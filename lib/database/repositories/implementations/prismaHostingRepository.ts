import { Prisma, Restaurant, RestaurantRoom, Personnel } from "@prisma/client";
import { HostingRepository } from "../interfaces/hostingRepository";
import { HostingFormData, HostingType } from "@/types/hosting";
import { logger } from "@/utils/logger";
import { db } from "@/lib/database/db";

export class PrismaHostingRepository implements HostingRepository {
  constructor(private prisma: typeof db) {}

  private mapToHostingFormData(hosting: any): HostingFormData | null {
    if (!hosting) return null;

    return {
      ...hosting,

      hostingType: hosting.hostingType as unknown as HostingType,
    };
  }

  private mapArrayToHostingFormData(hostings: any[]): HostingFormData[] {
    return hostings.map(
      (hosting) => this.mapToHostingFormData(hosting) as HostingFormData
    );
  }

  async findById(id: string, include?: Prisma.HostingInclude) {
    try {
      const result = await this.prisma.hosting.findUnique({
        where: { id },
        include,
      });
      const formattedResult = {
        ...result,
        variousInfos:
          result?.variousInfos?.map((info) => ({
            ...info,
            dbId: info.id,
          })) || [],
        distances:
          result?.distances?.map((distance) => ({
            ...distance,
            dbId: distance.id,
          })) || [],
        salles:
          result?.salles?.map((salle) => ({
            ...salle,
            dbId: salle.id,
          })) || [],
        activities:
          result?.activities?.map((activity) => ({
            ...activity,
            dbId: activity.id,
          })) || [],
        restaurants:
          result?.restaurants?.map(
            (restaurant: Restaurant & { rooms: RestaurantRoom[] }) => ({
              ...restaurant,
              dbId: restaurant.id,
              rooms:
                restaurant?.rooms?.map((room: RestaurantRoom) => ({
                  ...room,
                  id: room.id,
                  dbId: room.id,
                  name: room.name,
                })) || [],
            })
          ) || [],
        personnel:
          result?.personnel?.map((person: Personnel) => ({
            ...person,
            dbId: person.id,
          })) || [],
        stars: result?.stars?.toString(),
        postalCode: result?.postalCode?.toString(),
        numberOfRooms: result?.generalInfos?.numberOfRooms,
        numberOfBeds: result?.generalInfos?.numberOfBeds,
        numberOfMaxPeople: result?.generalInfos?.numberOfMaxPeople,
        numberOfBabyBeds: result?.generalInfos?.numberOfBabyBeds,
      };
      return this.mapToHostingFormData(formattedResult);
    } catch (error) {
      logger({
        message: "Error in findById:",
        context: error,
      }).error();
      throw error;
    }
  }

  async findAll() {
    try {
      const results = await this.prisma.hosting.findMany();
      return this.mapArrayToHostingFormData(results);
    } catch (error) {
      logger({
        message: "Error in findAll:",
        context: error,
      }).error();
      throw error;
    }
  }

  async findByOrganization(organizationId: string) {
    try {
      const results = await this.prisma.hosting.findMany({
        where: { organizationId },
      });
      return this.mapArrayToHostingFormData(results);
    } catch (error) {
      logger({
        message: "Error in findByOrganization:",
        context: error,
      }).error();
      throw error;
    }
  }

  async create(data: HostingFormData, include?: Prisma.HostingInclude) {
    try {
      const hostingData = this.sanitizeData(data);

      const result = await this.prisma.hosting.create({
        data: hostingData,
        include,
      });
      return this.mapToHostingFormData(result);
    } catch (error) {
      logger({
        message: "Error in create:",
        context: error,
      }).error();
      throw error;
    }
  }

  async update(
    id: string,
    data: HostingFormData,
    include?: Prisma.HostingInclude
  ) {
    try {
      if (!id) {
        throw new Error("ID is required for update");
      }

      if (!data) {
        throw new Error("Data is required for update");
      }

      const hostingData = this.sanitizeData(data);

      const result = await this.prisma.hosting.update({
        where: { id },
        data: hostingData,
        include,
      });

      return this.mapToHostingFormData(result);
    } catch (error) {
      logger({
        message: "Error in update:",
        context: error,
      }).error();
      throw error;
    }
  }

  async delete(id: string) {
    try {
      await this.prisma.hosting.delete({
        where: { id },
      });
    } catch (error) {
      logger({
        message: "Error in delete:",
        context: error,
      }).error();
      throw error;
    }
  }

  async search(query: {
    title?: string;
    city?: string;
    country?: string;
    hostingType?: HostingType;
    minRating?: number;
  }) {
    try {
      const { title, city, country, hostingType, minRating } = query;

      const results = await this.prisma.hosting.findMany({
        where: {
          ...(title && { title: { contains: title, mode: "insensitive" } }),
          ...(city && { city: { contains: city, mode: "insensitive" } }),
          ...(country && {
            country: { contains: country, mode: "insensitive" },
          }),
          ...(hostingType && { hostingType: hostingType as unknown as any }),
          ...(minRating !== undefined && { rating: { gte: minRating } }),
        },
      });

      return this.mapArrayToHostingFormData(results);
    } catch (error) {
      logger({
        message: "Error in search:",
        context: error,
      }).error();
      throw error;
    }
  }

  private sanitizeData(data: HostingFormData): any {
    if (!data) return {};

    const sanitized = { ...data };

    delete sanitized.deletePhoto;
    delete sanitized.createdAt;
    delete sanitized.updatedAt;

    if (sanitized.hostingType) {
      sanitized.hostingType = sanitized.hostingType as unknown as any;
    }

    // Convert empty string supplierId to null to avoid foreign key error
    if (sanitized.supplierId === "") {
      sanitized.supplierId = null;
    }

    return sanitized;
  }
}
