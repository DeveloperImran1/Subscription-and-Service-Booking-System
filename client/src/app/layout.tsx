import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { serverFetch } from "@/services/http";
import { IUser } from "@/types";
import { logoutUser } from "./(auth)/_services/logout.service";

export const metadata: Metadata = {
  title: "ServiSync | Subscription & Service Booking System",
  description: "Enterprise Subscription & Service Booking System with ACID Concurrency Locking & Instant Credit Restoration",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let user: IUser | null = null;
  try {
    const res = await serverFetch.get("/auth/me");
    const data = await res.json();
    if (data.success) {
      user = data.data;
    }
  } catch {}

  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex flex-col justify-between bg-[#f8fafc] text-slate-900">
        <Navbar user={user} onLogout={logoutUser} />
        <div className="flex-1">{children}</div>
        <Footer />
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
