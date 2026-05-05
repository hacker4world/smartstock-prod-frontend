import axios from "axios";

// Create a custom Axios instance
export const apiClient = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});
