import Link from "next/link";
import { ButtonHTMLAttributes } from "react";

interface PaginationProps {
  totalItems: number;
  itemsPerPage: number;
  currentPage: number;
  baseUrl: string;
  queryParam?: string;
}

const Pagination = ({
  totalItems,
  itemsPerPage,
  currentPage,
  baseUrl,
  queryParam = "page",
}: PaginationProps) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  if (totalPages <= 1) {
    return null;
  }

  // Génère un tableau de pages à afficher
  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      // Affiche toutes les pages si le nombre total est inférieur à maxPagesToShow
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      // Calcul pour afficher les pages autour de la page courante
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

      if (endPage - startPage < maxPagesToShow - 1) {
        startPage = Math.max(1, endPage - maxPagesToShow + 1);
      }

      // Ajoute toujours la première page
      if (startPage > 1) {
        pageNumbers.push(1);
        if (startPage > 2) {
          pageNumbers.push("...");
        }
      }

      // Ajoute les pages du milieu
      for (let i = startPage; i <= endPage; i++) {
        pageNumbers.push(i);
      }

      // Ajoute toujours la dernière page
      if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
          pageNumbers.push("...");
        }
        pageNumbers.push(totalPages);
      }
    }

    return pageNumbers;
  };

  // Construction de l'URL avec les paramètres de requête
  const getPageUrl = (page: number) => {
    const [pathname, existingQuery = ""] = baseUrl.split("?");
    const params = new URLSearchParams(existingQuery);
    params.set(queryParam, page.toString());

    return `${pathname}?${params.toString()}`;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="flex justify-center items-center mt-8 space-x-2">
      {currentPage > 1 && (
        <PaginationLink
          href={getPageUrl(currentPage - 1)}
          aria-label="Page précédente"
        >
          &laquo;
        </PaginationLink>
      )}

      {pageNumbers.map((page, index) =>
        typeof page === "number" ? (
          <PaginationLink
            key={index}
            href={getPageUrl(page)}
            active={page === currentPage}
            aria-label={`Page ${page}`}
            aria-current={page === currentPage ? "page" : undefined}
          >
            {page}
          </PaginationLink>
        ) : (
          <span key={index} className="px-3 py-2 text-sm">
            {page}
          </span>
        )
      )}

      {currentPage < totalPages && (
        <PaginationLink
          href={getPageUrl(currentPage + 1)}
          aria-label="Page suivante"
        >
          &raquo;
        </PaginationLink>
      )}
    </div>
  );
};

interface PaginationLinkProps extends ButtonHTMLAttributes<HTMLAnchorElement> {
  href: string;
  active?: boolean;
}

const PaginationLink = ({
  href,
  active,
  children,
  ...props
}: PaginationLinkProps) => {
  return (
    <Link
      href={href}
      {...props}
      className={`px-3 py-2 text-sm rounded-md ${
        active
          ? "bg-blue-600 text-white"
          : "bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700"
      }`}
    >
      {children}
    </Link>
  );
};

export default Pagination;
