import { twMerge } from "tailwind-merge";

const LabelBlock = ({
  children,
  label,
  className,
  error,
}: {
  children?: React.ReactNode;
  label: string;
  error?: string;
  className?: {
    container?: string;
    label?: string;
    content?: string;
  };
}) => {
  return (
    <div className="flex max-w-fit flex-col gap-1">
      {error && <span className="text-red-500 text-sm">{error}</span>}
      <div
        className={twMerge(
          "flex relative border border-slate-200 rounded-md overflow-hidden w-full",
          className?.container
        )}
      >
        <div
          className={twMerge(
            "bg-teal-700 text-white py-2 px-3 pr-8 font-medium flex items-center whitespace-nowrap flex-shrink-0 relative after:content-[''] after:absolute after:right-[-10px] after:top-0 after:w-[20px] after:h-full after:bg-teal-700 after:skew-x-[25deg]",
            className?.label
          )}
        >
          {label} :
        </div>
        {children && (
          <div
            className={twMerge(
              "flex items-center flex-1 bg-white w-full  pl-4",
              className?.content
            )}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  );
};

export default LabelBlock;
