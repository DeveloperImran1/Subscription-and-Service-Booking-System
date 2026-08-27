const BACKEND_API_URL =
  process.env.NEXT_PUBLIC_BASE_API_URL || "http://localhost:5000/api/v1";

export const getClientAuthToken = (): string | null => {
  if (typeof window === "undefined") return null;

  // 1. Check localStorage
  const localToken = localStorage.getItem("accessToken") || localStorage.getItem("auth_token");
  if (localToken) return localToken;

  // 2. Check document.cookie
  const match = document.cookie.match(/(?:^|;\s*)(?:auth_token|accessToken)=([^;]+)/);
  if (match) return decodeURIComponent(match[1]);

  return null;
};

export const clientFetch = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> => {
  const token = getClientAuthToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const response = await fetch(`${BACKEND_API_URL}${endpoint}`, {
    credentials: "include",
    headers,
    ...options,
  });

  return response;
};
