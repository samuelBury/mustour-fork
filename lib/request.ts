import { ClientFormData } from "@/types/client";
import { db } from "@/lib/database/db";

export const checkClientExists = (client: ClientFormData) => {
  return db.client.findFirst({
    cursor: {
      firstName_lastName_address_postalCode_city_country: {
        firstName: client.firstName,
        lastName: client.lastName,
        address: client.address,
        postalCode: client.postalCode,
        city: client.city,
        country: client.country,
      },
    },
  });
};
