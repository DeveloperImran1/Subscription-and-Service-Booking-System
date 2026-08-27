import { UserRole } from "@/types";

export type { UserRole };

export type RouteOwner = "ADMIN" | "STAFF" | "CUSTOMER" | "COMMON" | null;

export const isAuthRoute = (pathname: string): boolean => {
  return pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/forgot-password");
};

export const getRouteOwner = (pathname: string): RouteOwner => {
  if (pathname.startsWith("/admin")) return "ADMIN";
  if (pathname.startsWith("/staff")) return "STAFF";
  if (pathname.startsWith("/customer")) return "CUSTOMER";
  if (pathname.startsWith("/profile") || pathname.startsWith("/settings")) return "COMMON";
  return null;
};

export const getDefaultDashboardRoute = (role: UserRole | null | undefined): string => {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "STAFF":
      return "/staff/dashboard";
    case "CUSTOMER":
      return "/customer/dashboard";
    default:
      return "/login";
  }
};

export const isValidRedirectForRole = (redirectPath: string, role: UserRole): boolean => {
  const owner = getRouteOwner(redirectPath);
  if (owner === "COMMON" || owner === null) return true;
  return owner === role;
};
