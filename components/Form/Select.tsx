import { twMerge } from "tailwind-merge";

const Select = ({
  options,
  className,
  onChange,
  ...props
}: {
  options: {
    value: string;
    label: string;
  }[];
  className?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) => {
  return (
    <select
      {...props}
      className={twMerge(
        "w-fit text-black h-full outline-none bg-[#e4e4e4]",
        className
      )}
      onChange={onChange}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

export default Select;
