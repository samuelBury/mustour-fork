import { GeneralInfosFormData } from "@/types/hosting";

export interface GeneralInfosRepository {
  findById(id: string): Promise<GeneralInfosFormData | null>;
  // findAll(): Promise<GeneralInfosFormData[]>;
  // findByOrganization(organizationId: string): Promise<GeneralInfosFormData[]>;
  // create(data: GeneralInfosFormData): Promise<GeneralInfosFormData>;
  update(id: string, data: GeneralInfosFormData): Promise<GeneralInfosFormData>;
  upsert(id: string, data: GeneralInfosFormData): Promise<GeneralInfosFormData>;
  // delete(id: string): Promise<void>;
  // search(query: {
  //   numberOfRooms?: number;
  //   numberOfBeds?: number;
  //   numberOfMaxPeople?: number;
  //   numberOfBabyBeds?: number;
  // }): Promise<any[]>;
}
