import { MapPin } from "lucide-react";
import { twMerge } from "tailwind-merge";

interface BlockSelectProps {
  icon?: React.ReactNode;
  color?: string;
  children?: React.ReactNode;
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
            {selectOptions && (
              <select
                style={{ backgroundColor: color }}
                className="border-none focus:outline-none mx-2"
                value={selectedValue}
                onChange={(e) =>
                  onSelectChange && onSelectChange(e.target.value)
                }
              >
                {selectOptions.map((option) => (
                  <option
                    className="text-black"
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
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
