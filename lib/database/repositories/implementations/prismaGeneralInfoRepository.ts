import { PrismaClient, Prisma } from "@prisma/client";
import { GeneralInfosRepository } from "../interfaces/generalInfosRepository";
import { GeneralInfosFormData } from "@/types/hosting";
import { logger } from "@/utils/logger";

export class PrismaGeneralInfoRepository implements GeneralInfosRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: string, include?: Prisma.GeneralInfosInclude) {
    try {
      const result = await this.prisma.generalInfos.findUnique({
        where: { id },
        include,
      });
      return result;
    } catch (error) {
      logger({
        message: "Error in findById GeneralInfos:",
        context: error,
      }).error();
      throw error;
    }
  }

  async upsert(id: string, data: GeneralInfosFormData) {
    try {
      const result = await this.prisma.generalInfos.upsert({
        where: { hostingId: id },
        update: data,
        create: {
          ...data,
          hosting: {
            connect: { id },
          },
        },
      });
      return result;
    } catch (error) {
      logger({
        message: "Error in upsert GeneralInfos:",
        context: error,
      }).error();
      throw error;
    }
  }

  async update(id: string, data: GeneralInfosFormData) {
    try {
      const result = await this.prisma.generalInfos.update({
        where: { id },
        data,
      });
      return result;
    } catch (error) {
      logger({
        message: "Error in update GeneralInfos:",
        context: error,
      }).error();
      throw error;
    }
  }
}
