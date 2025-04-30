import { ButtonHTMLAttributes, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ForwardRefExoticComponent<
    Omit<React.SVGProps<SVGSVGElement>, "ref"> & {
      title?: string;
      titleId?: string;
    } & React.RefAttributes<SVGSVGElement>
  >;
  variant?: "primary" | "secondary" | "outline" | "transparent";
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
  className?: string;
  iconClassName?: string;
}

const Button = ({
  icon: Icon,
  variant = "primary",
  size = "md",
  iconClassName,
  children,
  className = "",
  type = "button",
  ...props
}: ButtonProps) => {
  const baseStyle =
    "inline-flex w-fit border-black border-1 items-center gap-2 rounded-sm font-medium transition-all disabled:opacity-50";

  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "bg-gray-200 text-gray-800 hover:bg-gray-300",
    outline: "border-2 border-blue-600 text-blue-600 hover:bg-blue-50",
    transparent: "bg-transparent text-black ",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-base",
    lg: "px-6 py-3 text-lg",
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <button
      type={type}
      className={twMerge(baseStyle, variants[variant], sizes[size], className)}
      {...props}
    >
      {Icon && (
        <Icon
          className={twMerge(iconSizes[size], iconClassName)}
          aria-hidden="true"
        />
      )}
      {children && children}
    </button>
  );
};

export default Button;
