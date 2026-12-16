import { LoginPage } from "@/components/builder/login-page";
import { getT } from "@/lib/builder/locale";

export const generateMetadata = async () => ({ title: (await getT())("sign_up"), robots: { index: false } });

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <LoginPage signup next={(await searchParams).next} />;
}
