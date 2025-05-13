import { twMerge } from "tailwind-merge";

const Select = ({
  options,
  className,
  onChange,
  value = "",
  style,
  ...props
}: {
  options: {
    value: string | number;
    label: string;
  }[];
  className?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  value?: string | number | null;
  style?: React.CSSProperties;
}) => {
  return (
    <select
      {...props}
      style={style}
      className={twMerge(
        "w-fit font-bold text-black h-full outline-none bg-lightGray2",
        className
      )}
      onChange={onChange}
      value={value ?? ""}
    >
      {Array.isArray(options) &&
        options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label.charAt(0).toUpperCase() + option.label.slice(1)}
          </option>
        ))}
    </select>
  );
};

export default Select;
