import PageComponent from "../PageComponent";

interface PageProps {
  params: Promise<{
    type: string;
  }>;
}

export default async function TypeAgeTypeAssociationsPage({
  params: paramsPromise,
}: PageProps) {
  const params = await paramsPromise;

  return <PageComponent params={params} />;
}
