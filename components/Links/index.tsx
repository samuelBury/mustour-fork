import Image from "next/image";

export const AgeTypeLink = ({ className }: { className?: string }) => {
  return (
    <a href="/admin/age-types" target="_blank" className={className}>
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
