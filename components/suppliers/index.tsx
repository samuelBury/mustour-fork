"use client";

import Link from "next/link";
import Image from "next/image";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "../SearchBar";
import { Star, Users, Plus, Package } from "lucide-react";

interface Supplier {
  id: string;
  reference: string;
  name: string;
  legalForm: string | null;
  siret: string | null;
  vatNumber: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  logo: string | null;
  rating: number;
  createdAt: Date;
  sector: string | null;
  category: string | null;
  employeeCount: number;
}

interface SuppliersProps {
  suppliers: Supplier[];
  totalSuppliers: number;
  currentPage: number;
  pageSize: number;
  searchQuery?: string;
  hasCreateSupplierFeature: boolean;
}

export default function Suppliers({
  suppliers,
  totalSuppliers,
  currentPage,
  pageSize,
  hasCreateSupplierFeature,
}: SuppliersProps) {
  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center">
        {[...Array(5)].map((_, index) => (
          <Star
            key={index}
            size={16}
            className={`${
              index < rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300 dark:text-gray-600"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Gestion des fournisseurs</h1>
        <SearchBar<Supplier>
          searchEndpoint="/api/supplier/search"
          formatLabel={(supplier) =>
            `${supplier.name} ${supplier.siret || ""} ${supplier.email || ""} ${
              supplier.city || ""
            } ${supplier.category || ""}`
          }
          formatLink={(supplier) => `/dashboard/suppliers/${supplier.id}`}
        />
        {hasCreateSupplierFeature && (
          <Link
            href="/dashboard/suppliers/new"
            className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-4 rounded-md flex items-center gap-2"
          >
            <Plus size={18} /> Ajouter un fournisseur
          </Link>
        )}
      </div>

      {suppliers.length === 0 ? (
        <div className="bg-gray-50 p-8 rounded-lg border border-gray-200 text-center">
          <Package className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">
            Aucun fournisseur trouvé
          </h2>
          <p className="text-gray-600 mb-6">
            Commencez par ajouter un fournisseur pour gérer vos partenaires.
          </p>
          {hasCreateSupplierFeature && (
            <Link
              href="/dashboard/suppliers/new"
              className="bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 px-4 rounded-md inline-flex items-center gap-2"
            >
              <Plus size={18} /> Ajouter votre premier fournisseur
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Fournisseur
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Catégorie
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Type / SIRET
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Contact
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Employés
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Note
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {suppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        {supplier.logo ? (
                          <Image
                            src={supplier.logo}
                            alt={supplier.name}
                            width={40}
                            height={40}
                            className="rounded-lg aspect-square object-contain border border-gray-200"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center">
                            <Package className="h-6 w-6 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-gray-900">
                            {supplier.name}
                          </div>
                          <div className="text-xs text-gray-400">
                            {supplier.reference}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {supplier.category && (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-cyan-100 text-cyan-800">
                          {supplier.category}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>
                        {supplier.legalForm && (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                            {supplier.legalForm}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        {supplier.siret || "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>
                        {supplier.email && (
                          <div className="text-sm">{supplier.email}</div>
                        )}
                        {supplier.phone && (
                          <div className="text-xs text-gray-400">
                            {supplier.phone}
                          </div>
                        )}
                        {supplier.city && (
                          <div className="text-xs text-gray-400">
                            {supplier.city}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1 text-teal-600" />
                        <span>{supplier.employeeCount}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {renderStars(supplier.rating)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Link
                        href={`/dashboard/suppliers/${supplier.id}`}
                        className="text-teal-600 hover:text-teal-900"
                      >
                        Voir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalSuppliers > 0 && (
        <div className="mt-6">
          <Pagination
            currentPage={currentPage}
            totalItems={totalSuppliers}
            itemsPerPage={pageSize}
            baseUrl="/dashboard/suppliers"
          />
        </div>
      )}
    </div>
  );
}
