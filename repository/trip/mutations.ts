import { db } from "@/lib/database/db";
import { getCurrentUser } from "@/lib/lucia";
import { TripSchemaData } from "@/types/trip";

export async function createTrip(data: TripSchemaData) {
  const user = await getCurrentUser();
  return db.trip.create({
    data: {
      code: data.code,
      name: data.name,
      organization: {
        connect: {
          id: user.organizationId,
        },
      },
      responsibleName: data.responsibleName,
      responsibleType: data.responsibleType,
      companyName: data.companyName,
      currency: data.currency,
      country: data.country,
      city: data.city,
      category: data.category,
      type: data.type,
      hostingType: data.hostingType,
      hostingName: data.hostingName,
      startDate: data.startDate,
      endDate: data.endDate,
    },
  });
}

export async function updateTrip(id: string, data: Partial<TripSchemaData>) {
  return db.trip.update({
    where: { id },
    data,
  });
}

export async function deleteTrip(id: string) {
  return db.trip.delete({
    where: { id },
  });
}
