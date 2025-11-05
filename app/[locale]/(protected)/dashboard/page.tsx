import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { FEATURES } from "@/app/constants/data";
import { getUserFeatures } from "@/actions/user-features";
import DashboardCard from "@/components/DashboardCard";
import { db } from "@/lib/database/db";

export default async function Dashboard() {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  // Récupération des features de l'utilisateur
  const { features } = await getUserFeatures();
  // Récupération des statistiques de l'utilisateur
  const [
    clientsCount,
    companiesCount,
    suppliersCount,
    hostingsCount,
    flightsCount,
    autocarsCount,
    tripsCount,
    reservationsCount,
  ] = await Promise.all([
    db.client.count({
      where: { organizationId: user.organizationId },
    }),
    db.company.count({
      where: { organizationId: user.organizationId },
    }),
    db.supplier.count({
      where: { organizationId: user.organizationId },
    }),
    db.hosting.count({
      where: { organizationId: user.organizationId },
    }),
    db.flight.count({
      where: { organizationId: user.organizationId, transportMode: "FLIGHT" },
    }),
    db.flight.count({
      where: { organizationId: user.organizationId, transportMode: "AUTOCAR" },
    }),
    db.trip.count({
      where: { organizationId: user.organizationId },
    }),
    db.reservation.count({
      where: { organizationId: user.organizationId },
    }),
  ]);

  // Récupération des données pour les features spécifiques
  const hasCreateClientFeature = features.includes(FEATURES.CREATE_CLIENT);
  const hasCreateCompanyFeature = features.includes(FEATURES.CREATE_COMPANY);
  const hasCreateSupplierFeature = features.includes(FEATURES.CREATE_SUPPLIER);
  const hasCreateHostingFeature = features.includes(FEATURES.CREATE_HOSTING);
  const hasCreateFlightFeature = features.includes(FEATURES.CREATE_FLIGHT);
  const hasAgencyFlightAccess = features.includes(
    FEATURES.AGENCY_FLIGHT_ACCESS
  );
  const hasCreateAutocarFeature = features.includes(FEATURES.CREATE_AUTO_CAR);
  const hasCreateTripFeature = features.includes(FEATURES.CREATE_TRIP);
  // Construction des sections du dashboard
  const dashboardSections = [
    {
      title: "Clients",
      count: clientsCount,
      icon: "👥",
      link: "/dashboard/clients",
      createLink: hasCreateClientFeature
        ? "/dashboard/clients/new-client"
        : null,
      createText: "Nouveau client",
      color: "bg-blue-100 dark:bg-blue-900",
    },
    {
      title: "Sociétés",
      count: companiesCount,
      icon: "🏢",
      link: "/dashboard/companies",
      createLink: hasCreateCompanyFeature ? "/dashboard/companies/new" : null,
      createText: "Nouvelle société",
      color: "bg-indigo-100 dark:bg-indigo-900",
    },
    {
      title: "Fournisseurs",
      count: suppliersCount,
      icon: "🚚",
      link: "/dashboard/suppliers",
      createLink: hasCreateSupplierFeature ? "/dashboard/suppliers/new" : null,
      createText: "Nouveau fournisseur",
      color: "bg-cyan-100 dark:bg-cyan-900",
    },
    {
      title: "Hébergements",
      count: hostingsCount,
      icon: "🏨",
      link: "/dashboard/hebergement",
      createLink: hasCreateHostingFeature
        ? "/dashboard/hebergement/create"
        : null,
      createText: "Nouvel hébergement",
      color: "bg-green-100 dark:bg-green-900",
    },
    {
      title: "Transports",
      count: autocarsCount + flightsCount,
      icon: "🚢",
      createText: "Nouveau transport",
      color: "bg-amber-100 dark:bg-amber-900",
      description: "Gérez vos vols et autocars",
      subModules: [
        {
          title: "Vols",
          count: flightsCount,
          icon: "✈️",
          link: "/dashboard/flight",
          createLink: hasCreateFlightFeature
            ? "/dashboard/flight/create"
            : null,
          createText: "Nouveau vol",
        },
        {
          title: "Autocars",
          count: autocarsCount,
          icon: "🚌",
          link: "/dashboard/autocar",
          createLink: hasCreateAutocarFeature
            ? "/dashboard/autocar/create"
            : null,
          createText: "Nouvel autocar",
        },
      ],
    },
    {
      title: "Voyages",
      count: tripsCount,
      icon: "🚗",
      link: "/dashboard/trip",
      createLink: hasCreateTripFeature ? "/dashboard/trip/add" : null,
      createText: "Nouveau voyage",
      color: "bg-purple-100 dark:bg-purple-900",
    },
    {
      title: "Réservations",
      count: reservationsCount,
      icon: "📋",
      link: "/dashboard/reservation",
      createLink: "/dashboard/reservation/add",
      createText: "Nouvelle réservation",
      color: "bg-pink-100 dark:bg-pink-900",
    },
  ];

  // Section spéciale pour les agences de voyage
  const agencySection = hasAgencyFlightAccess
    ? {
        title: "Vols de mon agence",
        count: null, // On pourrait calculer le nombre de vols de l'agence ici
        icon: "🔍",
        link: "/dashboard/agency-flights",
        createLink: null,
        createText: null,
        color: "bg-orange-100 dark:bg-orange-900",
        description: "Accédez aux vols gérés par votre agence",
      }
    : null;

  return (
    <div className="container px-4 py-8 mx-auto">
      <h1 className="mb-8 text-3xl font-bold">Tableau de bord</h1>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {dashboardSections.map((section) => (
          <DashboardCard
            key={section.title}
            title={section.title}
            count={section.count}
            icon={section.icon}
            link={section.link}
            createLink={section.createLink}
            createText={section.createText}
            color={section.color}
            subModules={section.subModules}
          />
        ))}

        {agencySection && (
          <DashboardCard
            title={agencySection.title}
            count={agencySection.count}
            icon={agencySection.icon}
            link={agencySection.link}
            color={agencySection.color}
            description={agencySection.description}
          />
        )}
      </div>

      {user.role === "ADMIN" && (
        <div className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">Administration</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <DashboardCard
              title="Tableau de bord admin"
              icon="⚙️"
              link="/admin/analytics"
              color="bg-gray-100 dark:bg-gray-800"
            />
            <DashboardCard
              title="Gestion des utilisateurs"
              icon="👤"
              link="/admin/user-management"
              color="bg-gray-100 dark:bg-gray-800"
            />
          </div>
        </div>
      )}
    </div>
  );
}
