import { httpClient } from "./httpClient";

export async function loginApi(payload) {
  const { data } = await httpClient.post("/auth/login", payload);
  return data.data;
}

export async function meApi() {
  const { data } = await httpClient.get("/auth/me");
  return data.data;
}
