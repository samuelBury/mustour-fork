import { forwardRef } from "react";
import { twMerge } from "tailwind-merge";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  type?: string;
  placeholder?: string;
  className?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ type = "text", placeholder, className, ...props }, ref) => {
    return (
      <input
        {...props}
        ref={ref}
        type={type}
        className={twMerge("text-center font-bold outline-none", className)}
        placeholder={placeholder}
      />
    );
  }
);

Input.displayName = "Input";

export default Input;
