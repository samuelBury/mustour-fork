import { getTripById } from "@/actions/tripActions";
import TripForm from "@/components/Trip";
import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import { notFound } from "next/navigation";

interface TripPageProps {
  params: Promise<{ id: string }>;
}

const TripDetailPage = async ({ params }: TripPageProps) => {
  const hasEditTripFeature = await hasFeature(FEATURES.CREATE_TRIP);

  if (!hasEditTripFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  const { id } = await params;
  const { success, data } = await getTripById(id);

  if (!success || !data.trip) {
    return notFound();
  }

  // Convert dates from ISO strings to Date objects for the form
  // The data comes from formatTripData which converts dates to ISO strings

  return <TripForm initialTripData={data} />;
};

export default TripDetailPage;
