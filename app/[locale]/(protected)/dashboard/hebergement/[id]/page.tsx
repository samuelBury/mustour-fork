import Hebergement from "@/components/Hosting";
import { hostingRepository } from "@/lib/database";

const HebergementPage = async ({ params }: { params: { id: string } }) => {
  const hosting = await hostingRepository.findById(params.id);

  return <Hebergement hosting={hosting} />;
};

export default HebergementPage;
