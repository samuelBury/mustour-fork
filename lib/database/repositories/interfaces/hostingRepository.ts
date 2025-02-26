import { HostingFormData, HostingType } from "@/types/hosting";

export interface HostingRepository {
  findById(id: string): Promise<HostingFormData | null>;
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
