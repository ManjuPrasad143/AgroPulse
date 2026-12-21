import { redirect } from "next/navigation";
import { SessionProvider } from "next-auth/react";

import { auth } from "~/server/auth";
import { DashboardNav } from "~/components/dashboard/nav";
import { Toaster } from "~/components/ui/toaster";
import { LanguageProvider } from "~/providers/language-provider";
import { OfflineIndicator } from "~/components/offline-indicator";
import { DraftManager } from "~/components/draft-manager";
import { FarmerLiveLocationControl } from "~/components/dashboard/farmer-live-location-control";
import { RoleBasedDashboardContent } from "~/components/dashboard/role-based-content";
import { FarmerAIChat } from "~/components/dashboard/farmer-ai-chat";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <SessionProvider session={session}>
      <LanguageProvider>
        <div className="min-h-screen bg-gray-50">
          <DashboardNav role={session.user.role} />

          <main className="min-h-screen pt-14 lg:ml-64 lg:pt-16">
            <div className="p-4 lg:p-6">
              <RoleBasedDashboardContent role={session.user.role}>
                {session.user.role === "FARMER" && (
                  <FarmerLiveLocationControl />
                )}
                {children}
              </RoleBasedDashboardContent>
            </div>
          </main>

          <Toaster />
          <OfflineIndicator />
          <DraftManager />
          {session.user.role === "FARMER" && <FarmerAIChat />}
        </div>
      </LanguageProvider>
    </SessionProvider>
  );
}
