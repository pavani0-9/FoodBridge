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

export function formatLocalTime(time) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return time;
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
}

export function toWorkflowDelivery(delivery) {
  const orderId = `delivery-${delivery.id}`;
  const deliveryStatus = delivery.status?.toLowerCase() || "assigned";
  const status = deliveryStatus === "delivered" ? "delivered" : "assigned";
  const reservation = {
    id: delivery.id,
    serverDeliveryId: delivery.id,
    orderId,
    foodId: delivery.foodId,
    name: delivery.foodName,
    category: delivery.category || "Other",
    quantity: Number.parseFloat(delivery.quantity) || 0,
    location: delivery.location || "",
    expiryDate: delivery.expiryDate || "",
    expiryTime: delivery.expiryTime || "23:59",
    donorId: delivery.donorId,
    donorName: delivery.donorName,
    donorEmail: delivery.donorEmail,
    recipientId: delivery.recipientId,
    recipientName: delivery.recipientName,
    recipientEmail: delivery.recipientEmail,
    assignedAgentId: delivery.agentId,
    assignedAgentName: delivery.agentName,
    assignedAgentEmail: delivery.agentEmail,
    status,
    otp: delivery.otp || "",
    tipAmount: Number(delivery.tipAmount) || 0,
    createdAt: new Date().toISOString()
  };
  const order = {
    id: orderId,
    recipientId: delivery.recipientId,
    recipientName: delivery.recipientName,
    recipientEmail: delivery.recipientEmail,
    name: delivery.foodName,
    category: delivery.category || "Other",
    quantity: reservation.quantity,
    location: delivery.location || "",
    assignedAgentId: delivery.agentId,
    assignedAgentName: delivery.agentName,
    assignedAgentEmail: delivery.agentEmail,
    tipAmount: reservation.tipAmount,
    tipMethod: "cash",
    tipStatus: reservation.tipAmount > 0 ? "pending_arrival" : "none",
    status: deliveryStatus,
    pendingDeliveryOtps: {},
    createdAt: reservation.createdAt
  };

  return { reservation, order };
}
