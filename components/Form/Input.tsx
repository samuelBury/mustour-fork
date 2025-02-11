const Input = ({
  type,
  placeholder,
  className,
}: {
  type: string;
  placeholder: string;
  className?: string;
}) => {
  return (
    <input
      type={type}
      className={`w-full h-full outline-none ${className}`}
      placeholder={placeholder}
    />
  );
};

export default Input;
