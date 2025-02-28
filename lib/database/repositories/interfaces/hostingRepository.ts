import { HostingFormData, HostingType } from "@/types/hosting";
import { Prisma } from "@prisma/client";

export interface HostingRepository {
  findById(
    id: string,
    include?: Prisma.HostingInclude
  ): Promise<HostingFormData | null>;
  findAll(): Promise<HostingFormData[]>;
  findByOrganization(organizationId: string): Promise<HostingFormData[]>;
  create(data: HostingFormData): Promise<HostingFormData>;
  update(id: string, data: HostingFormData): Promise<HostingFormData>;
  delete(id: string): Promise<void>;
  search(query: {
    title?: string;
    city?: string;
    country?: string;
    hostingType?: HostingType;
    minRating?: number;
  }): Promise<any[]>;
}
