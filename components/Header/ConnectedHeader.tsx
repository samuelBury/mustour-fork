"use client";
import Image from "next/image";
import { Link } from "@/i18n.config";
import UserMenu from "./UserMenu";
import Breadcrumb from "@/components/Breadcrumb";

const ConnectedHeader = () => {
  return (
    <>
      <header className="fixed bg-[#166678] text-white top-0 left-0 w-full shadow-md z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center">
              <Image
                src="/images/logo/logo.svg"
                alt="logo"
                width={140}
                height={30}
                className="w-auto h-8"
              />
            </Link>
            <UserMenu />
          </div>
        </div>
        <Breadcrumb
          className={{
            link: "text-white",
            separator: "text-white",
            container: "pb-2 pl-4",
          }}
        />
      </header>
    </>
  );
};

export default ConnectedHeader;
