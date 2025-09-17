import TripForm from "@/components/Trip";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";

interface TripPageProps {
  params: Promise<{ id: string }>;
}

const TripDetailPage = async ({ params }: TripPageProps) => {
  const hasEditTripFeature = await hasFeature(FEATURES.CREATE_TRIP);

  if (!hasEditTripFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const { id } = await params;

  return <TripForm tripId={id} />;
};

export default TripDetailPage;
