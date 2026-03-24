import { AqfMonitorClient } from "./aqf-monitor-client";

type AqfMonitorPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AqfMonitorPage({ searchParams }: AqfMonitorPageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  return <AqfMonitorClient initialSearchParams={resolvedSearchParams} />;
}
