import { PrismaClient } from "@prisma/client";

const prismaClientSingleton = () => {
  return new PrismaClient();
};

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

let prisma: ReturnType<typeof prismaClientSingleton>;

if (process.env.NODE_ENV !== "production") {
  if (!globalThis.prismaGlobal) {
    console.log("Creating new Prisma client");
    globalThis.prismaGlobal = prismaClientSingleton();
  }
  prisma = globalThis.prismaGlobal;
} else {
  prisma = prismaClientSingleton();
}

export default prisma;
