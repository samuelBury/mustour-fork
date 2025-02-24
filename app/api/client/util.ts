import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import {
  ClientFormData,
  LinkedClientFormData,
  SecondaryAddress,
} from "@/types/client";

export const formDataToObject = async (
  request: Request
): Promise<
  ClientFormData & { secondaryAddressesToDelete: string[] } & {
    linkedClients: LinkedClientFormData[];
    secondaryAddresses: SecondaryAddress[];
  } & { photoFile: File | null }
> => {
  const input = await request.formData();

  return {
    firstName: input.get("firstName")?.toString() || "",
    lastName: input.get("lastName")?.toString() || "",
    civility: input.get("civility")?.toString() || "",
    birthDate: input.get("birthDate")?.toString(),
    birthPlace: input.get("birthPlace")?.toString() || "",
    nationality: input.get("nationality")?.toString() || "",
    profession: input.get("profession")?.toString() || "",
    rating: Number(input.get("rating")?.toString() || "0"),
    address: input.get("address")?.toString() || "",
    postalCode: input.get("postalCode")?.toString() || "",
    city: input.get("city")?.toString() || "",
    country: input.get("country")?.toString() || "",
    phone: input.get("phone")?.toString() || "",
    homePhone: input.get("homePhone")?.toString() || "",
    officePhone: input.get("officePhone")?.toString() || "",
    email: input.get("email")?.toString() || "",
    linkedClients: JSON.parse(input.get("linkedClients")?.toString() || "[]"),
    secondaryAddresses: JSON.parse(
      input.get("secondaryAddresses")?.toString() || "[]"
    ),
    secondaryAddressesToDelete: JSON.parse(
      input.get("secondaryAddressesToDelete")?.toString() || "[]"
    ),
    photoFile: input.get("photo") as File | null,
  };
};

export const uploadPhoto = async (
  photoFile: File,
  entityId: string,
  entityType: string,
  createdBy: string
) => {
  const storageService = new FirebaseStorageService();
  const result = await storageService.uploadFile(photoFile, {
    entityId,
    entityType,
    createdBy,
  });

  return result.url;
};
