import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import ListTrip from "@/components/Trip/listTrip";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    size?: string;
  }>;
}
const TripPage = async ({ searchParams }: PageProps) => {
  const hasCreateTripFeature = await hasFeature(FEATURES.CREATE_TRIP);

  if (!hasCreateTripFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  return <ListTrip />;
};

export default TripPage;
