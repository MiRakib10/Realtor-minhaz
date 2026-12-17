import { getAllProperties } from "@/lib/properties-store";
import HomeClient from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const properties = await getAllProperties();
  return <HomeClient initialProperties={properties} />;
}
