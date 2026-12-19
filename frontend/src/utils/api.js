import axios from "axios";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export const api = axios.create({ baseURL: API_BASE_URL });

export function toUiRole(role) {
  return role === "DELIVERY_AGENT"
    ? "deliveryAgent"
    : role?.toLowerCase();
}

export function getApiErrorMessage(error, fallback) {
  if (!axios.isAxiosError(error)) throw error;

  return error.response?.data?.message || (error.response
    ? fallback
    : "Unable to connect to FoodBridge. Check that the backend is running.");
}

export function toUiFood(food, user) {
  return {
    id: food.id,
    name: food.foodName,
    category: food.category || "Other",
    quantity: Number.parseFloat(food.quantity) || 0,
    location: food.location || "",
    manufactureDate: food.manufactureDate || "",
    manufactureTime: food.manufactureTime || "",
    expiryDate: food.expiryDate || "",
    expiryTime: food.expiryTime || "23:59",
    donorId: food.donorId,
    donorEmail: user?.id === food.donorId ? user.email : "",
    donorName: user?.id === food.donorId
      ? user.name
      : `Donor #${food.donorId}`,
    recipientId: food.recipientId,
    status: food.status?.toLowerCase() || "available"
  };
}
