import { MapPin, ChevronDown, ChevronRight } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { useState, Children, useEffect } from "react";
import Button from "./Button";

interface BlockTitleProps {
  title: string;
  icon?: React.ReactNode;
  color?: string;
  children?: React.ReactNode;
  classNames?: {
    title?: string;
    content?: string;
    hr?: string;
    rightElement?: string;
    container?: string;
    titleContainer?: string;
    rightElementOutside?: string;
  };
  actionButton?: React.ReactNode;
  defaultFolded?: boolean;
  forceCanBeFolded?: boolean;
  rightElement?: React.ReactNode;
  rightElementOutside?: React.ReactNode;
  outside?: boolean;
}

const BlockTitle = ({
  title,
  icon = false,
  color = "#1B4965",
  children,
  classNames,
  actionButton,
  defaultFolded = true,
  forceCanBeFolded = false,
  rightElement,
  rightElementOutside,
  outside = false,
}: BlockTitleProps) => {
  const [isFolded, setIsFolded] = useState(defaultFolded);

  const canBeFolded =
    forceCanBeFolded !== undefined
      ? forceCanBeFolded
      : Children.count(children) > 0;

  useEffect(() => {
    setIsFolded(defaultFolded);
  }, [defaultFolded]);

  return (
    <>
      <div
        className={twMerge(
          "flex flex-col w-full pt-2 pb-4 rounded-t-md",
          classNames?.container
        )}
      >
        <div className="flex w-full flex-col">
          <div
            className={twMerge(
              "flex w-full items-center",
              classNames?.titleContainer
            )}
          >
            <div
              style={{ backgroundColor: color }}
              className={twMerge(
                `text-lg text-white flex items-center gap-2 w-fit pl-5 py-2 font-bold rounded-tl-[30px]`,
                classNames?.title,
                canBeFolded ? "cursor-pointer" : "cursor-default"
              )}
            >
              {icon || <MapPin className="w-5 h-5" />}
              <span className="pr-5">{title}</span>
              {rightElement && !outside && (
                <div className={twMerge("flex pr-5", classNames?.rightElement)}>
                  {rightElement}
                </div>
              )}
              {actionButton}
            </div>
            {rightElement && outside && (
              <div className={twMerge("flex pr-5", classNames?.rightElement)}>
                {rightElement}
              </div>
            )}

            {canBeFolded && (
              <Button
                variant="transparent"
                size="sm"
                type="button"
                className="bg-blue-100 p-1 ml-2"
                onClick={() => canBeFolded && setIsFolded(!isFolded)}
              >
                {isFolded ? (
                  <ChevronRight className="w-5 h-5 fill-primary" />
                ) : (
                  <ChevronDown className="w-5 h-5 fill-primary" />
                )}
              </Button>
            )}
            {rightElementOutside && (
              <div
                className={twMerge(
                  "flex items-start justify-start ",
                  classNames?.rightElementOutside
                )}
              >
                {rightElementOutside}
              </div>
            )}
          </div>
          <hr
            style={{ borderColor: color }}
            className={twMerge("w-full border-t border-2", classNames?.hr)}
          />
        </div>
        {(!isFolded || !canBeFolded) && (
          <div
            className={twMerge(
              "flex p-4 bg-[#F0ECE3] rounded-lg flex-col gap-6",
              classNames?.content
            )}
          >
            {children}
          </div>
        )}
      </div>
    </>
  );
};
export default BlockTitle;
