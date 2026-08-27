"use server";

import { loginValidationSchema } from "../_validations/auth.validation";
import { zodValidator } from "@/lib/utils/zod-validator";
import { serverFetch } from "@/services/http";
import { setCookie } from "./token-handlers.service";
import { getCookieOptions } from "@/lib/auth/cookie-config";
import { getDefaultDashboardRoute, UserRole } from "@/lib/auth/auth-utils";
import jwt, { JwtPayload } from "jsonwebtoken";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export const loginUser = async (_currentState: any, formData: FormData): Promise<any> => {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const redirectTo = formData.get("redirect") as string | null;

  const payload = { email, password };

  const validation = zodValidator(payload, loginValidationSchema);
  if (!validation.success) {
    return validation;
  }

  let userRole: UserRole = "CUSTOMER";

  try {
    const res = await serverFetch.post("/auth/login", {
      body: JSON.stringify(validation.data),
    });

    const result = await res.json();

    if (!result.success) {
      return {
        success: false,
        message: result.message || "Invalid credentials. Please try again.",
      };
    }

    const { accessToken, refreshToken, user } = result.data;
    const cookieBase = getCookieOptions();

    // Store in HTTP-only cookies
    await setCookie("accessToken", accessToken, {
      ...cookieBase,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    await setCookie("refreshToken", refreshToken, {
      ...cookieBase,
      maxAge: 90 * 24 * 60 * 60 * 1000,
    });

    // Client-side readable cookie to easily inspect auth state
    await setCookie("userRole", user.role, {
      ...cookieBase,
      httpOnly: false,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    userRole = user.role;
  } catch (error: any) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    return {
      success: false,
      message: error.message || "Failed to connect to backend server.",
    };
  }

  revalidatePath("/", "layout");

  if (redirectTo && redirectTo.startsWith("/")) {
    redirect(redirectTo);
  } else {
    redirect(getDefaultDashboardRoute(userRole));
  }
};
