import { httpClient } from "./httpClient";

export async function fetchProductsApi(params = {}) {
  try {
    const response = await httpClient.get("/products", { params });
    
    // 🔍 DEBUG: Log the ACTUAL API response
    console.log("🔍 RAW API RESPONSE:", response);
    console.log("🔍 response.data:", response.data);
    console.log("🔍 response.status:", response.status);
    
    const { data } = response;
    
    // Backend returns: { success: true, message: "...", data: { items: [...], pagination: {...} } }
    // Extract the actual data
    let result;
    
    if (data && data.data && typeof data.data === 'object') {
      // Standard backend format: { success: true, data: { items: [...], pagination: {...} } }
      result = data.data;
      console.log("✅ Extracted from data.data:", result);
    } else if (data && data.items) {
      // Direct format: { items: [...], pagination: {...} }
      result = data;
      console.log("✅ Using data directly:", result);
    } else if (Array.isArray(data)) {
      // Array format: [...]
      result = { items: data, pagination: { page: 1, pageSize: data.length, total: data.length, totalPages: 1 } };
      console.log("✅ Converted array to object:", result);
    } else {
      console.warn("⚠️ Unexpected response format, using empty array");
      result = { items: [], pagination: { page: 1, pageSize: 0, total: 0, totalPages: 1 } };
    }
    
    const items = result.items || [];
    const pagination = result.pagination || { page: 1, pageSize: items.length, total: items.length, totalPages: 1 };
    
    console.log("🎯 FINAL PRODUCTS:", items);
    console.log("🎯 Product count:", items.length);
    if (items.length > 0) {
      console.log("🎯 First product:", items[0]);
      console.log("🎯 Product fields:", Object.keys(items[0]));
    }
    
    return { 
      items: Array.isArray(items) ? items : [],
      pagination
    };
  } catch (error) {
    console.error("❌ fetchProductsApi error:", error);
    console.error("❌ Error response:", error.response);
    console.error("❌ Error status:", error.response?.status);
    console.error("❌ Error data:", error.response?.data);
    console.error("❌ Error message:", error.message);
    throw error;
  }
}

export async function fetchProductByIdApi(productId) {
  const { data } = await httpClient.get(`/products/${productId}`);
  return data.data || data;
}
