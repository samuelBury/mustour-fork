// /lib/db/repositories/implementations/prismaHostingRepository.ts
import { PrismaClient, Prisma } from "@prisma/client";
import { HostingRepository } from "../interfaces/hostingRepository";
import { HostingFormData, HostingType } from "@/types/hosting";
import { logger } from "@/utils/logger";

export class PrismaHostingRepository implements HostingRepository {
  constructor(private prisma: PrismaClient) {}

  // Méthode privée pour convertir les données du modèle Prisma au type HostingFormData
  private mapToHostingFormData(hosting: any): HostingFormData | null {
    if (!hosting) return null;

    return {
      ...hosting,
      // Conversion explicite du type de hostingType
      hostingType: hosting.hostingType as unknown as HostingType,
    };
  }

  // Convertit un tableau de résultats Prisma en HostingFormData[]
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
      return this.mapToHostingFormData(result);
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

  async create(data: HostingFormData) {
    try {
      // Convertir les types si nécessaire
      const hostingData = this.sanitizeData(data);

      const result = await this.prisma.hosting.create({
        data: hostingData,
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

  async update(id: string, data: HostingFormData) {
    try {
      if (!id) {
        throw new Error("ID is required for update");
      }

      if (!data) {
        throw new Error("Data is required for update");
      }

      // Convertir les types si nécessaire
      const hostingData = this.sanitizeData(data);

      const result = await this.prisma.hosting.update({
        where: { id },
        data: hostingData,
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

  // Méthode privée pour convertir les types de données
  private sanitizeData(data: HostingFormData): any {
    if (!data) return {};

    // Créer une copie pour ne pas modifier l'original
    const sanitized = { ...data };

    // Convertir rating en nombre
    if (sanitized.rating !== undefined) {
      sanitized.rating =
        typeof sanitized.rating === "string"
          ? parseFloat(sanitized.rating) || 0
          : sanitized.rating;
    }

    // Supprimer les champs qui ne sont pas dans le modèle Prisma
    delete sanitized.deletePhoto;

    // Gérer hostingType si présent
    if (sanitized.hostingType) {
      sanitized.hostingType = sanitized.hostingType as unknown as any;
    }

    return sanitized;
  }
}
