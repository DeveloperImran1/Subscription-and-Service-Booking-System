"use server";

import { registerValidationSchema } from "../_validations/auth.validation";
import { zodValidator } from "@/lib/utils/zod-validator";
import { serverFetch } from "@/services/http";
import { setCookie } from "./token-handlers.service";
import { getCookieOptions } from "@/lib/auth/cookie-config";
import { getDefaultDashboardRoute } from "@/lib/auth/auth-utils";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export const registerCustomer = async (_currentState: any, formData: FormData): Promise<any> => {
  const fullName = formData.get("fullName") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const address = formData.get("address") as string;
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  const payload = {
    fullName,
    email,
    phone,
    address,
    password,
    confirmPassword,
  };

  const validation = zodValidator(payload, registerValidationSchema);
  if (!validation.success) {
    return validation;
  }

  try {
    const res = await serverFetch.post("/auth/register", {
      body: JSON.stringify({
        fullName,
        email,
        phone,
        address,
        password,
      }),
    });

    const result = await res.json();

    if (!result.success) {
      return {
        success: false,
        message: result.message || "Registration failed. Please try again.",
      };
    }

    const { accessToken, refreshToken, user } = result.data;
    const cookieBase = getCookieOptions();

    // 1. Store in HTTP-only cookies
    await setCookie("accessToken", accessToken, {
      ...cookieBase,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    await setCookie("refreshToken", refreshToken, {
      ...cookieBase,
      maxAge: 90 * 24 * 60 * 60 * 1000,
    });

    // 2. Store client-accessible cookies
    await setCookie("auth_token", accessToken, {
      ...cookieBase,
      httpOnly: false,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    await setCookie("userRole", user.role, {
      ...cookieBase,
      httpOnly: false,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  } catch (error: any) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    return {
      success: false,
      message: error.message || "Network error. Please try again later.",
    };
  }

  revalidatePath("/", "layout");
  redirect(getDefaultDashboardRoute("CUSTOMER"));
};
