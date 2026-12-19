import { cached, post, put, request } from "./client";

export const login = (username, password) =>
  post("/auth/login", { username, password });
export const register = (username, email, password) =>
  post("/auth/register", { username, email, password });
export const getMe = () => request("/auth/me");

export const getProfile = () => cached("/users/me", 30000);
export const updateProfile = (profile) => put("/users/me", profile);
export const updateInterests = (names) =>
  post(
    "/users/me/interests",
    names.map((name) => ({ name })),
  );
export const getAccountExport = () => request("/users/me/export");
export const getRecommendations = () => cached("/recommendations", 30000);
