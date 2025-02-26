// /lib/db/repositories/implementations/prismaHostingRepository.ts
import { PrismaClient } from "@prisma/client";
import { HostingRepository } from "../interfaces/hostingRepository";
import { HostingFormData, HostingType } from "@/types/hosting";

export class PrismaHostingRepository implements HostingRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string) {
    try {
      const result = await this.prisma.hosting.findUnique({
        where: { id },
      });
      return result;
    } catch (error) {
      console.error("Error in findById:", error);
      throw error;
    }
  }

  async findAll() {
    try {
      return await this.prisma.hosting.findMany();
    } catch (error) {
      console.error("Error in findAll:", error);
      throw error;
    }
  }

  async findByOrganization(organizationId: string) {
    try {
      return await this.prisma.hosting.findMany({
        where: { organizationId },
      });
    } catch (error) {
      console.error("Error in findByOrganization:", error);
      throw error;
    }
  }

  async create(data: HostingFormData) {
    try {
      // Convertir les types si nécessaire
      const hostingData = this.sanitizeData(data);

      return await this.prisma.hosting.create({
        data: hostingData,
      });
    } catch (error) {
      console.error("Error in create:", error);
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

      console.log("Updating hosting with ID:", id);
      console.log("Update data:", data);

      // Convertir les types si nécessaire
      const hostingData = this.sanitizeData(data);

      const result = await this.prisma.hosting.update({
        where: { id },
        data: hostingData,
      });

      console.log("Update result:", result);
      return result;
    } catch (error) {
      console.error("Error in update:", error);
      throw error;
    }
  }

  async delete(id: string) {
    try {
      await this.prisma.hosting.delete({
        where: { id },
      });
    } catch (error) {
      console.error("Error in delete:", error);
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

      return await this.prisma.hosting.findMany({
        where: {
          ...(title && { title: { contains: title, mode: "insensitive" } }),
          ...(city && { city: { contains: city, mode: "insensitive" } }),
          ...(country && {
            country: { contains: country, mode: "insensitive" },
          }),
          ...(hostingType && { hostingType }),
          ...(minRating !== undefined && { rating: { gte: minRating } }),
        },
      });
    } catch (error) {
      console.error("Error in search:", error);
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

    return sanitized;
  }
}
