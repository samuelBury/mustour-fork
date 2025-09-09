import Image from "next/image";

export const ParamSettingLink = ({
  className,
  href = "/admin/age-types",
  title = "Gérer les types d'âge",
  target = "_blank",
}: {
  className?: string;
  href?: string;
  title?: string;
  target?: string;
}) => {
  return (
    <a href={href} title={title} target={target} className={className}>
      <Image
        src="/svgs/icons/creation2.svg"
        alt="creation"
        width={20}
        height={20}
        className="w-5 h-5"
      />
    </a>
  );
};
