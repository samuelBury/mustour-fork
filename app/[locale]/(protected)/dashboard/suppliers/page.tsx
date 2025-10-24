import { validateSession } from "@/lib/lucia";
import { redirect } from "next/navigation";
import { FEATURES } from "@/app/constants/data";
import { getUserFeatures } from "@/actions/user-features";
import { db } from "@/lib/database/db";
import Suppliers from "@/components/suppliers";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    size?: string;
    search?: string;
  }>;
}

export default async function SuppliersListPage({ searchParams }: PageProps) {
  const { user } = await validateSession();

  if (!user) {
    redirect("/sign-in");
  }

  // Récupération des features de l'utilisateur
  const { features } = await getUserFeatures();

  // Paramètres de pagination et recherche
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const pageSize = Number(params.size) || 10;
  const searchQuery = params.search || "";
  const skip = (currentPage - 1) * pageSize;

  // Condition de recherche
  const whereCondition = {
    organizationId: user.organizationId,
    ...(searchQuery && {
      OR: [
        { name: { contains: searchQuery, mode: "insensitive" as const } },
        { siret: { contains: searchQuery, mode: "insensitive" as const } },
        { email: { contains: searchQuery, mode: "insensitive" as const } },
        { city: { contains: searchQuery, mode: "insensitive" as const } },
        { category: { contains: searchQuery, mode: "insensitive" as const } },
      ],
    }),
  };

  const [totalSuppliers, suppliers] = await Promise.all([
    db.supplier.count({
      where: whereCondition,
    }),
    db.supplier.findMany({
      where: whereCondition,
      select: {
        id: true,
        reference: true,
        name: true,
        legalForm: true,
        siret: true,
        vatNumber: true,
        email: true,
        phone: true,
        city: true,
        country: true,
        logo: true,
        rating: true,
        createdAt: true,
        sector: true,
        category: true,
        // Inclure le nombre d'employés
        employeeCompanies: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: pageSize,
    }),
  ]);

  // Transformer les données pour ajouter le compte d'employés
  const suppliersWithEmployeeCount = suppliers.map((supplier) => {
    const { employeeCompanies, ...supplierData } = supplier;
    return {
      ...supplierData,
      employeeCount: employeeCompanies.length,
    };
  });

  const hasCreateSupplierFeature = features.includes(FEATURES.CREATE_SUPPLIER);

  return (
    <Suppliers
      suppliers={suppliersWithEmployeeCount}
      totalSuppliers={totalSuppliers}
      currentPage={currentPage}
      pageSize={pageSize}
      searchQuery={searchQuery}
      hasCreateSupplierFeature={hasCreateSupplierFeature}
    />
  );
}
