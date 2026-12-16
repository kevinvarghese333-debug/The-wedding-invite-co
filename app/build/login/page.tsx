import { LoginPage } from "@/components/builder/login-page";
import { getT } from "@/lib/builder/locale";

export const generateMetadata = async () => ({ title: (await getT())("nav_login"), robots: { index: false } });

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; out?: string }> }) {
  const sp = await searchParams;
  return <LoginPage next={sp.next} out={sp.out === "1"} />;
}
