import axios from "axios";
import url from "@/lib/url";

/** POST to the AI routes of the main backend (/api/ai/*), authenticated like every other call. */
export const aiPost = <T = any>(path: string, payload: unknown) => {
  const token = localStorage.getItem("token");
  return axios.post<T>(`${url}/ai/${path}`, payload, {
    headers: { Authorization: `${token}` },
  });
};

/** A message the user can act on, from a failed AI request. */
export const aiErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 429) return "You've reached the hourly limit for AI requests. Try again in a while.";
    if (error.response?.status === 503) return "The AI assistant isn't available right now.";
    if (!error.response) return "Couldn't reach the server. Check your connection and try again.";
  }
  return "The AI request failed. Try again in a moment.";
};
