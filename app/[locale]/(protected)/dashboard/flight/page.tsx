import { getFlightsByOrganization } from "@/actions/flight.actions";

import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import Flights from "@/components/flights";
import { db } from "@/lib/database/db";
import { validateSession } from "@/lib/lucia";
import { TransportMode } from "@prisma/client";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    size?: string;
  }>;
}
const FlightPage = async ({ searchParams }: PageProps) => {
  const hasCreateFlightFeature = await hasFeature(FEATURES.CREATE_FLIGHT);

  if (!hasCreateFlightFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const { user } = await validateSession();
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const pageSize = Number(params.size) || 10;

  const skip = (currentPage - 1) * pageSize;

  const flights = await getFlightsByOrganization(
    skip,
    pageSize,
    "FLIGHT" as TransportMode
  );
  const totalFlights = await db.flight.count({
    where: {
      organizationId: user.organizationId,
      transportMode: "FLIGHT",
    },
  });
  return (
    <Flights
      flights={flights}
      totalFlights={totalFlights}
      currentPage={currentPage}
      pageSize={pageSize}
    />
  );
};

export default FlightPage;
