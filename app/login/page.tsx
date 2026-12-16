import { redirect } from "next/navigation";
import { builderUrl } from "@/lib/config";

export const dynamic = "force-dynamic";

/* Logging in happens in the builder: this catches anyone who types it on the main address. */
export default function Page() {
  redirect(`${builderUrl()}/login`);
}
