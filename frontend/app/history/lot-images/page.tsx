import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { LotImagesClient } from "../../lot-images/lot-images-client";

export default async function HistoryLotImagesPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect("/login?next=/history/lot-images");
  }
  return <LotImagesClient />;
}
