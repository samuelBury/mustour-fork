import { MapPin } from "lucide-react";
import { twMerge } from "tailwind-merge";

interface BlockTitleProps {
  title: string;
  icon?: React.ReactNode;
  color?: string;
  children?: React.ReactNode;
  classNames?: {
    title?: string;
    content?: string;
  };
  actionButton?: React.ReactNode;
}

const BlockTitle = ({
  title,
  icon = false,
  color = "#1B4965",
  children,
  classNames,
  actionButton,
}: BlockTitleProps) => {
  return (
    <>
      <div className="flex flex-col gap-2 w-full pt-2 pb-4 rounded-t-md">
        <div className="flex w-full flex-col">
          <div className="flex justify-between items-center">
            <div
              className={twMerge(
                `text-lg flex items-center gap-2 w-fit bg-[${color}]  pl-5 py-2 font-medium rounded-tl-[30px]`,
                classNames?.title
              )}
            >
              {icon || <MapPin className="w-5 h-5" />}
              <span className="pr-5">{title}</span>
              {actionButton}
            </div>
          </div>
          <hr className={`w-full border-t border-2 border-[${color}]`} />
        </div>
        <div
          className={twMerge("flex p-4 flex-col gap-6", classNames?.content)}
        >
          {children}
        </div>
      </div>
    </>
  );
};

export default BlockTitle;
