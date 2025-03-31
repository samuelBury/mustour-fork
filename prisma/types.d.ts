import { Prisma } from "@prisma/client";

declare module "@prisma/client" {
  namespace Prisma {
    interface FlightInclude {
      seatPurchases?:
        | boolean
        | { select?: any }
        | { include?: { seatBaggages?: boolean | { select?: any } } };
    }

    interface FlightCreateInput {
      seatPurchases?: {
        create?: any;
        createMany?: {
          data: any[];
        };
      };
    }

    interface FlightSelect {
      seatPurchases?: boolean | { select?: any };
    }

    interface SeatPurchaseInclude {
      seatBaggages?: boolean | { select?: any };
    }

    interface SeatPurchaseCreateInput {
      seatBaggages?: {
        create?: any;
        createMany?: {
          data: any[];
        };
      };
    }

    interface SeatPurchaseSelect {
      seatBaggages?: boolean | { select?: any };
    }
  }
}
