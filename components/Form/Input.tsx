import { twMerge } from "tailwind-merge";

const Input = ({
  type,
  placeholder,
  className,
  ...props
}: {
  type: string;
  placeholder?: string;
  className?: string;
}) => {
  return (
    <input
      {...props}
      type={type}
      className={twMerge("text-center font-bold outline-none", className)}
      placeholder={placeholder}
    />
  );
};

export default Input;
