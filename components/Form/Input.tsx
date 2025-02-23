const Input = ({
  type,
  placeholder,
  className,
  ...props
}: {
  type: string;
  placeholder: string;
  className?: string;
}) => {
  return (
    <input
      {...props}
      type={type}
      className={`w-full h-full outline-none ${className}`}
      placeholder={placeholder}
    />
  );
};

export default Input;
