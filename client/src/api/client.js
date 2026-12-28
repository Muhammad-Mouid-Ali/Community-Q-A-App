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

// Fired when the saved token stops working (expired or account deleted).
// AuthContext listens for it and signs the user out.
export const SESSION_EXPIRED_EVENT = "askhive:session-expired";

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only a 401 on a request that sent a token means the session is over.
    // A wrong password on login is also a 401, but no token was sent.
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error) {
  if (!error.response) return "Cannot reach the server. Is the API running?";
  return error.response.data?.error?.message || "Something went wrong.";
}

export default api;
