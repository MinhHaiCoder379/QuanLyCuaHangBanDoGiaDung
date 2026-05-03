import { httpClient } from "./httpClient";

export async function createOrderApi(payload) {
  const { data } = await httpClient.post("/orders", payload);
  return data.data;
}

export async function fetchMyOrdersApi(params = {}) {
  const { data } = await httpClient.get("/orders/my", { params });
  return data.data;
}

export async function cancelOrderApi(orderId) {
  const { data } = await httpClient.delete(`/orders/${orderId}`);
  return data.data;
}
