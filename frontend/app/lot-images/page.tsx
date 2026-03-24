import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { LotImagesClient } from "./lot-images-client";

export default async function LotImagesPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect("/login?next=/lot-images");
  }
  return <LotImagesClient />;
}
