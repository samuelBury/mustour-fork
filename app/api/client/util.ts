import { FirebaseStorageService } from "@/lib/storage/FirebaseStorageService";
import {
  ClientFormData,
  LinkedClientFormData,
  SecondaryAddress,
} from "@/types/client";
import { logger } from "@/utils/logger";
import { PrismaClient } from "@prisma/client";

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

export const deleteAndUploadPhoto = async ({
  photoFile,
  entityId,
  entityType,
  createdBy,
  prisma,
}: {
  photoFile: File;
  entityId: string;
  entityType: string;
  createdBy: string;
  prisma?: PrismaClient;
}) => {
  const storageService = new FirebaseStorageService();

  try {
    if (prisma) {
      const { photo } = await prisma.client.findUnique({
        where: { id: entityId },
        select: { photo: true },
      });
      if (photo) {
        await storageService.deleteFile(photo);
      }
    }
  } catch (error) {
    logger({
      message: "Failed to delete photo",
      context: error,
    }).error();
  }
  const result = await storageService.uploadFile(
    photoFile,
    {
      entityId,
      entityType,
      createdBy,
    },
    "photos"
  );

  return result.url;
};
