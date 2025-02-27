import { MapPin } from "lucide-react";
import { twMerge } from "tailwind-merge";
import Select from "./Form/Select";

interface BlockSelectProps {
  icon?: React.ReactNode;
  color?: string;
  children?: React.ReactNode;
  title?: string;
  classNames?: {
    title?: string;
    content?: string;
    container?: string;
    subContainer?: string;
  };
  selectOptions?: {
    label: string;
    value: string;
  }[];
  onSelectChange?: (value: string) => void;
  selectedValue?: string;
  rightElement?: React.ReactNode;
}

const BlockSelect = ({
  icon = false,
  color = "#1B4965",
  children,
  classNames,
  selectOptions,
  onSelectChange,
  selectedValue,
  rightElement,
  title,
}: BlockSelectProps) => {
  return (
    <div
      className={twMerge(
        "flex flex-col gap-2 w-full pt-2 pb-4 rounded-t-md",
        classNames?.container
      )}
    >
      <div className="flex w-full flex-col">
        <div
          className={twMerge(
            "flex justify-between items-center",
            classNames?.subContainer
          )}
        >
          <div
            style={{ backgroundColor: color }}
            className={twMerge(
              `text-lg flex items-center gap-2  pl-5 py-2 font-medium rounded-tl-[30px]`,
              classNames?.title
            )}
          >
            {icon || <MapPin className="w-5 h-5" />}
            {selectOptions ? (
              <Select
                onChange={(e) =>
                  onSelectChange && onSelectChange(e.target.value)
                }
                style={{ backgroundColor: color }}
                value={selectedValue}
                options={selectOptions}
              />
            ) : (
              <span className="text-lg font-medium">{title}</span>
            )}
          </div>
          {rightElement && (
            <div className="flex items-center pr-5">{rightElement}</div>
          )}
        </div>
        <hr
          style={{ borderColor: color }}
          className={`w-full border-t border-2 `}
        />
      </div>
      <div className={twMerge("flex p-4 flex-col gap-6", classNames?.content)}>
        {children}
      </div>
    </div>
  );
};

export default BlockSelect;
