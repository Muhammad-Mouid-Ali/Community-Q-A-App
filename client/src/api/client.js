import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL;
export function fileUrl(path) {
  return path ? `${API_URL}${path}` : null;
}
export const TOKEN_KEY = "askhive_token";

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function errorMessage(error) {
  if (!error.response) return "Cannot reach the server. Is the API running?";
  return error.response.data?.error?.message || "Something went wrong.";
}

export default api;
