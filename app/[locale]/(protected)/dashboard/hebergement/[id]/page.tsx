import Hebergement from "@/components/Hosting";
import { hostingRepository } from "@/lib/database";

const HebergementPage = async (props: { params: Promise<{ id: string }> }) => {
  const params = await props.params;
  const hosting = await hostingRepository.findById(params.id, {
    generalInfos: true,
  });

  console.log("hosting", hosting);

  return <Hebergement hosting={hosting} />;
};

export default HebergementPage;
