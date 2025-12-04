import { twMerge } from "tailwind-merge";

const Select = ({
  options,
  className,
  onChange,
  value = "",
  style,
  disabled = false,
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
  disabled?: boolean;
}) => {
  return (
    <select
      {...props}
      style={style}
      className={twMerge(
        "w-full font-bold text-black h-full outline-none bg-lightBrown2",
        className,
        disabled && "opacity-50 cursor-not-allowed"
      )}
      onChange={onChange}
      value={value ?? ""}
      disabled={disabled}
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
