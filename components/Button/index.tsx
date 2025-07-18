import { ButtonHTMLAttributes, ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import Link, { LinkProps } from "next/link";

interface BaseButtonProps {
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

interface ButtonAsButtonProps
  extends BaseButtonProps,
    ButtonHTMLAttributes<HTMLButtonElement> {
  href?: never;
}

interface ButtonAsLinkProps
  extends BaseButtonProps,
    Omit<LinkProps, "className"> {
  href: string;
  type?: never;
}

type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps;

const Button = ({
  icon: Icon,
  variant = "primary",
  size = "md",
  iconClassName,
  children,
  className = "",
  type = "button",
  href,
  ...props
}: ButtonProps) => {
  const baseStyle =
    "inline-flex w-fit border-black border-1 items-center gap-2 rounded-sm font-medium transition-all disabled:opacity-50";

  const variants = {
    primary: "bg-primary-950 text-white hover:bg-blue-700",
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

  const combinedClassName = twMerge(
    baseStyle,
    variants[variant],
    sizes[size],
    className
  );

  const content = (
    <>
      {Icon && (
        <Icon
          className={twMerge(iconSizes[size], iconClassName)}
          aria-hidden="true"
        />
      )}
      {children && children}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={combinedClassName}
        {...(props as Omit<LinkProps, "href" | "className">)}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={combinedClassName}
      {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {content}
    </button>
  );
};

export default Button;
