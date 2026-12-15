import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BankMateriRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; review?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.section) query.set("section", params.section);
  if (params.review) query.set("review", params.review);
  if (params.tab) query.set("tab", params.tab);
  const qs = query.toString();
  redirect(qs ? `/materials?${qs}` : "/materials");
}
