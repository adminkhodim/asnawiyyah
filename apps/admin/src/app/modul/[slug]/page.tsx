import ModulePlaceholderPage from "@/components/ModulePlaceholder";

export default async function ModulePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ModulePlaceholderPage moduleId={slug} />;
}
