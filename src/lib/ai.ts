import axios from "axios";
import url from "@/lib/url";

/** POST to the AI routes of the main backend (/api/ai/*), authenticated like every other call. */
export const aiPost = <T = any>(path: string, payload: unknown) => {
  const token = localStorage.getItem("token");
  return axios.post<T>(`${url}/ai/${path}`, payload, {
    headers: { Authorization: `${token}` },
  });
};
