
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json"
  }
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// AuthContext registers its logout() here. This file is not a React
// component, so it can't use hooks or context directly.
let onUnauthorized = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

// If any request comes back 401 (expired or invalid token), log out.
// Skip the login request: a wrong password is also 401 and should
// only show the error message on the login form.
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url === "/auth/login";

    if (error.response?.status === 401 && !isLoginRequest && onUnauthorized) {
      onUnauthorized();
    }

    return Promise.reject(error);
  }
);

export default API;
