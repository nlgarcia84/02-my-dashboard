import { WidgetsGrid } from "@/components/dashboard/WidgetsGrid";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "SEO Title",
};

export default function MainPage() {
  return (
    <div className="p-2">
      <h1 className="text-3xl">Dashboard</h1>
      <h2 className="text-xl">Información general</h2>
      <WidgetsGrid />
    </div>
  );
}
