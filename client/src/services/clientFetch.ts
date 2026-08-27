const BACKEND_API_URL =
  process.env.NEXT_PUBLIC_BASE_API_URL || "http://localhost:5000/api/v1";

export const clientFetch = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> => {
  return fetch(`${BACKEND_API_URL}${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
};
