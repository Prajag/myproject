import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SfaviKillerLotClient } from "./sfavi-killer-lot-client";

export default async function SfaviKillerLotPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect("/login?next=/sfavi-killer-lot");
  }
  return <SfaviKillerLotClient />;
}

