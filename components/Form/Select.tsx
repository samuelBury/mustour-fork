const Select = ({
  options,
  className,
  ...props
}: {
  options: {
    value: string;
    label: string;
  }[];
  className?: string;
}) => {
  return (
    <select
      {...props}
      className={`w-full text-black h-full outline-none bg-[#e4e4e4] ${className}`}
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
