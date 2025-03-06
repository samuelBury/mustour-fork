"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { twMerge } from "tailwind-merge";

const Breadcrumb = ({
  className,
}: {
  className?: {
    container?: string;
    link?: string;
    separator?: string;
  };
}) => {
  const pathname = usePathname();

  // On split la route en segments
  const segments = pathname.split("/").filter(Boolean);

  return (
    <nav className={twMerge("text-sm text-gray-600", className?.container)}>
      <ul className="flex items-center space-x-2">
        <li>
          <Link
            href="/"
            className={twMerge(
              "text-blue-600 hover:underline",
              className?.link
            )}
          >
            Accueil
          </Link>
        </li>
        {segments.map((segment, index) => {
          // Reconstituer le chemin progressif
          const href = "/" + segments.slice(0, index + 1).join("/");

          return (
            <li key={href} className="flex items-center">
              <span className={twMerge("mx-2", className?.separator)}>/</span>
              <Link
                href={href}
                className={twMerge(
                  "text-blue-600 hover:underline capitalize",
                  className?.link
                )}
              >
                {decodeURIComponent(segment)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default Breadcrumb;
