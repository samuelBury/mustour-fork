import { hasFeature } from "@/actions/user-features";
import { FEATURES } from "@/app/constants/data";
import ListTrip from "@/components/Trip/listTrip";
import { getTripsByPage } from "@/actions/tripActions";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    size?: string;
  }>;
}

const TripPage = async ({ searchParams }: PageProps) => {
  const hasCreateTripFeature = await hasFeature(FEATURES.CREATE_TRIP);
  const params = await searchParams;

  if (!hasCreateTripFeature) {
    return <div>Vous n'avez pas accès à cette fonctionnalité</div>;
  }

  // Récupérer les paramètres de pagination
  const page = Number(params.page) || 1;
  const size = Number(params.size) || 10;

  // Récupérer les voyages pour la page actuelle
  const { success, data } = await getTripsByPage(page, size);

  if (!success) {
    return <div>Erreur lors du chargement des voyages</div>;
  }

  return (
    <ListTrip
      initialTrips={data.trips}
      totalTrips={data.total}
      currentPage={page}
      pageSize={size}
    />
  );
};

export default TripPage;
