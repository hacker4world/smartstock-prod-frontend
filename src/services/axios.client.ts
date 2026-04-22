import axios from "axios";

// Create a custom Axios instance
export const apiClient = axios.create({
  baseURL: "http://localhost:4000/api", // Your base URL
  withCredentials: true, // Essential for sending cookies/cross-origin credentials
  timeout: 10000, // Optional: 10-second timeout
  headers: {
    "Content-Type": "application/json", // Optional: Default headers
    Accept: "application/json",
  },
});
