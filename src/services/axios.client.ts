import axios from "axios";

// Read the API base URL from Vite env (VITE_API_BASE_URL) or fall back to localhost
const base_url = import.meta.env.VITE_API_BASE_URL;

// Create a custom Axios instance
export const apiClient = axios.create({
  baseURL: base_url,
  withCredentials: true,
  // 0 disables Axios' default timeout (no client-side request timeout).
  timeout: 0,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

export { base_url };
