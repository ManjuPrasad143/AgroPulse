import { redirect } from "next/navigation";

import { AnalyticsDashboard } from "~/components/analytics/analytics-dashboard";
import { auth } from "~/server/auth";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return <AnalyticsDashboard />;
}
