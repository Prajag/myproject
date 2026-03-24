import { OpYieldClient } from "./op-yield-client";

type OpYieldPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function OpYieldPage({ searchParams }: OpYieldPageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  return <OpYieldClient initialSearchParams={resolvedSearchParams} />;
}
