"use server";

import { deleteCookie } from "./token-handlers.service";
import { serverFetch } from "@/services/http";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export const logoutUser = async () => {
  try {
    await serverFetch.post("/auth/logout");
  } catch {
    // Continue with clearing cookies
  }

  await deleteCookie("accessToken");
  await deleteCookie("refreshToken");
  await deleteCookie("auth_token");
  await deleteCookie("userRole");

  revalidatePath("/", "layout");
  redirect("/login");
};
