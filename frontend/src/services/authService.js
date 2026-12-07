import api from "./api";

const TOKEN_KEY = "stocksphere_token";

// Register a new user.
export const register = async (userData) => {
  const response = await api.post("/auth/register", userData);

  return response.data;
};

// Log in an existing user.
export const login = async (credentials) => {
  const response = await api.post("/auth/login", credentials);

  return response.data;
};

// Get the currently authenticated user.
export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");

  return response.data;
};

// Save the JWT token after successful authentication.
export const saveToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token);
};

// Remove the JWT token during logout.
export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

// Check whether a token exists.
export const getToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};
