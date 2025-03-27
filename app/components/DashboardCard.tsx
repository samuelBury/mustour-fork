import Link from "next/link";

interface DashboardCardProps {
  title: string;
  count?: number | null;
  icon: string;
  link: string;
  createLink?: string | null;
  createText?: string | null;
  color?: string;
  description?: string;
}

const DashboardCard = ({
  title,
  count,
  icon,
  link,
  createLink,
  createText,
  color = "bg-blue-100 dark:bg-blue-900",
  description,
}: DashboardCardProps) => {
  return (
    <div className={`rounded-lg shadow-md overflow-hidden ${color}`}>
      <Link
        href={link}
        className="block p-6 hover:opacity-90 transition-opacity"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-bold mb-1">{title}</h3>
            {count !== null && count !== undefined && (
              <p className="text-3xl font-bold mt-2 mb-3">{count}</p>
            )}
            {description && (
              <p className="text-sm opacity-80 mt-1">{description}</p>
            )}
          </div>
          <div className="text-3xl">{icon}</div>
        </div>
      </Link>

      {createLink && createText && (
        <div className="border-t border-opacity-20 border-black dark:border-white p-3">
          <Link
            href={createLink}
            className="text-sm font-medium hover:underline flex items-center"
          >
            <span className="mr-1">+</span> {createText}
          </Link>
        </div>
      )}
    </div>
  );
};

export default DashboardCard;
