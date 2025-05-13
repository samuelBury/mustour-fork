import Link from "next/link";

interface SubModuleProps {
  title: string;
  count?: number | null;
  icon: string;
  link: string;
  createLink?: string | null;
  createText?: string | null;
  color?: string;
}

interface DashboardCardProps {
  title: string;
  count?: number | null;
  icon: string;
  link: string | null;
  createLink?: string | null;
  createText?: string | null;
  color?: string;
  description?: string;
  subModules?: SubModuleProps[];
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
  subModules,
}: DashboardCardProps) => {
  const mainContent = (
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
  );

  return (
    <div
      className={`rounded-lg shadow-md overflow-hidden flex flex-col justify-between ${color}`}
    >
      {link ? (
        <Link
          href={link}
          className="block p-6 hover:opacity-90 transition-opacity"
        >
          {mainContent}
        </Link>
      ) : (
        <div
          className={`p-6 ${
            subModules ? "hover:opacity-90 transition-opacity" : ""
          }`}
        >
          {mainContent}
        </div>
      )}

      {subModules && (
        <div className="border-t border-opacity-20 border-black dark:border-white">
          {subModules.map((subModule, index) => (
            <div
              key={index}
              className="border-b border-opacity-10 border-black dark:border-white last:border-b-0"
            >
              <Link
                href={subModule.link}
                className="block p-4 hover:bg-black hover:bg-opacity-5 dark:hover:bg-white dark:hover:bg-opacity-5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-xl mr-3">{subModule.icon}</span>
                    <div>
                      <span className="font-medium">{subModule.title}</span>
                      {subModule.count !== null &&
                        subModule.count !== undefined && (
                          <span className="ml-2 text-sm opacity-70">
                            ({subModule.count})
                          </span>
                        )}
                    </div>
                  </div>
                  <span className="text-sm">›</span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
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
