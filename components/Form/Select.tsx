const Select = ({
  options,
  className,
  onChange,
  value,
}: {
  options: {
    value: string;
    label: string;
  }[];
  className?: string;
  onChange: (value: string) => void;
  value: string;
}) => {
  return (
    <select
      className={`w-full h-full outline-none ${className}`}
      onChange={(e) => onChange(e.target.value)}
      value={value}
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
