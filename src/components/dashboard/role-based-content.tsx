"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { type UserRole } from "../../../generated/prisma";

const farmerOnlyRoutes = ["/dashboard/listings", "/dashboard/bids"];
const buyerOnlyRoutes = [
  "/dashboard/browse",
  "/dashboard/my-bids",
  "/dashboard/matchmaking",
];

function isRouteOrChild(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function RoleBasedDashboardContent({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const currentPath = pathname ?? "";

  const isFarmerRoute = farmerOnlyRoutes.some((route) =>
    isRouteOrChild(currentPath, route),
  );
  const isBuyerRoute = buyerOnlyRoutes.some((route) =>
    isRouteOrChild(currentPath, route),
  );
  const canAccessRoute =
    pathname !== null &&
    (role === "FARMER"
      ? !isBuyerRoute
      : role === "BUYER"
        ? !isFarmerRoute
        : !isFarmerRoute && !isBuyerRoute);

  useEffect(() => {
    if (pathname !== null && !canAccessRoute) {
      router.replace(role === "ADMIN" ? "/" : "/dashboard");
    }
  }, [canAccessRoute, pathname, role, router]);

  if (!canAccessRoute) return null;

  return children;
}
