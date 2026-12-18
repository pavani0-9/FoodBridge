export const demoDeliveryAgents = [
  {
    name: "Asha",
    email: "asha@foodbridge.demo",
    password: "demo123",
    role: "deliveryAgent",
    rating: "4.9",
    eta: "20–30 min",
    serviceArea: "Available for this pickup",
    isDemo: true
  },
  {
    name: "Ravi",
    email: "ravi@foodbridge.demo",
    password: "demo123",
    role: "deliveryAgent",
    rating: "4.8",
    eta: "25–35 min",
    serviceArea: "Available for this pickup",
    isDemo: true
  },
  {
    name: "Imran",
    email: "imran@foodbridge.demo",
    password: "demo123",
    role: "deliveryAgent",
    rating: "4.9",
    eta: "20–35 min",
    serviceArea: "Available for this pickup",
    isDemo: true
  }
];

export const tipPaymentMethods = [
  { id: "cash", label: "Cash" },
  { id: "phonepe", label: "PhonePe" },
  { id: "gpay", label: "Google Pay" },
  { id: "paytm", label: "Paytm" }
];

export const DELIVERY_OTP_DELAY_MS = 2 * 60 * 1000;

export function getDashboardPath(role) {
  if (role === "donor") return "/donor";
  if (role === "deliveryAgent") return "/agent";
  return "/recipient";
}

export function getAvailableDeliveryAgents(registeredUsers = []) {
  const agentsByEmail = new Map(
    demoDeliveryAgents.map(agent => [agent.email, agent])
  );
  registeredUsers
    .filter(user => user.role === "deliveryAgent")
    .forEach(agent => agentsByEmail.set(agent.email, {
      rating: "New",
      eta: "30–40 min",
      serviceArea: "Available for this pickup",
      ...agent,
      isDemo: false
    }));

  return Array.from(agentsByEmail.values());
}

export function normalizeFoodValue(value) {
  return String(value || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function getExpiryDate(food) {
  return new Date(`${food.expiryDate || ""}T${food.expiryTime || "23:59"}`);
}

export function groupAvailableFoods(foods, now = new Date()) {
  const groups = new Map();

  foods.forEach(food => {
    const quantity = Number(food.quantity);
    const expiry = getExpiryDate(food);
    if (quantity <= 0 || !Number.isFinite(quantity) ||
      Number.isNaN(expiry.getTime()) || expiry <= now) {
      return;
    }

    const key = JSON.stringify([
      normalizeFoodValue(food.name),
      normalizeFoodValue(food.location)
    ]);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        name: food.name,
        category: food.category,
        location: food.location,
        quantity: 0,
        stockItems: [],
        earliestExpiry: expiry
      };
      groups.set(key, group);
    }

    group.quantity += quantity;
    group.stockItems.push(food);
    if (expiry < group.earliestExpiry) group.earliestExpiry = expiry;
  });

  return Array.from(groups.values(), group => {
    const stockItems = group.stockItems.slice().sort(
      (left, right) => getExpiryDate(left) - getExpiryDate(right)
    );

    return {
      ...group,
      stockItems,
      donorCount: new Set(stockItems.map(item => item.donorEmail || item.donor)).size
    };
  });
}

export function createId(prefix) {
  return `${prefix}-${globalThis.crypto.randomUUID()}`;
}

export function createDeliveryOtp() {
  const randomValue = new Uint32Array(1);
  globalThis.crypto.getRandomValues(randomValue);
  return String(randomValue[0] % 1000000).padStart(6, "0");
}

export function createPendingDeliveryOtps(reservations, orderId) {
  return Object.fromEntries(
    reservations
      .filter(reservation =>
        reservation.orderId === orderId && reservation.status !== "delivered"
      )
      .map(reservation => [reservation.id, createDeliveryOtp()])
  );
}

export function releaseDueDeliveryOtps(now = Date.now()) {
  const orders = JSON.parse(localStorage.getItem("foodOrders") || "[]");
  const reservations = JSON.parse(localStorage.getItem("foodReservations") || "[]");
  const dueOrders = new Map(orders
    .filter(order => Object.keys(order.pendingDeliveryOtps || {}).length > 0
      && Number.isFinite(Date.parse(order.otpAvailableAt))
      && Date.parse(order.otpAvailableAt) <= now)
    .map(order => [order.id, order]));

  if (dueOrders.size === 0) return false;

  const updatedReservations = reservations.map(reservation => {
    const order = dueOrders.get(reservation.orderId);
    const otp = order?.pendingDeliveryOtps?.[reservation.id];

    return otp && !reservation.otp
      ? { ...reservation, otp, status: "assigned" }
      : reservation;
  });
  const releasedAt = new Date(now).toISOString();
  const updatedOrders = orders.map(order => dueOrders.has(order.id)
    ? { ...order, pendingDeliveryOtps: {}, otpReleasedAt: releasedAt }
    : order);

  localStorage.setItem("foodReservations", JSON.stringify(updatedReservations));
  localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
  return true;
}

export function allocateFoodReservation(foods, groupKey, amount, recipient, checkout) {
  const group = groupAvailableFoods(foods).find(item => item.key === groupKey);
  if (!group || !checkout?.agent || amount <= 0 || amount > group.quantity) return null;

  const orderId = createId("order");
  const tipAmount = Number(checkout.tipAmount) || 0;
  const tipMethod = tipAmount > 0 ? "pending" : "none";
  const order = {
    id: orderId,
    recipientEmail: recipient.email,
    recipientName: recipient.name,
    name: group.name,
    category: group.category,
    location: group.location,
    quantity: amount,
    assignedAgentEmail: checkout.agent.email,
    assignedAgentName: checkout.agent.name,
    agentEta: checkout.agent.eta,
    tipAmount,
    tipMethod,
    tipStatus: tipAmount === 0
      ? "none"
      : "pending_arrival",
    status: "agent_selected",
    createdAt: new Date().toISOString()
  };
  let remaining = amount;
  const allocations = new Map();
  const reservations = [];

  group.stockItems.forEach(stock => {
    if (remaining <= 0) return;

    const available = Number(stock.quantity);
    const quantity = Math.min(available, remaining);
    const updatedQuantity = Math.max(0, Math.round((available - quantity) * 1000) / 1000);
    allocations.set(stock.id, updatedQuantity);
    remaining = Math.max(0, Math.round((remaining - quantity) * 1000) / 1000);

    reservations.push({
      id: createId("delivery"),
      orderId,
      foodId: stock.id,
      name: stock.name,
      category: stock.category,
      quantity,
      location: stock.location,
      expiryDate: stock.expiryDate,
      expiryTime: stock.expiryTime,
      donorEmail: stock.donorEmail,
      donorName: stock.donor || stock.donorName || "Food donor",
      recipientEmail: recipient.email,
      recipientName: recipient.name,
      status: "agent_selected",
      assignedAgentEmail: checkout.agent.email,
      assignedAgentName: checkout.agent.name,
      agentEta: checkout.agent.eta,
      otp: "",
      createdAt: new Date().toISOString()
    });
  });

  if (remaining > 0) return null;

  return {
    orderId,
    order,
    donations: foods.map(food => allocations.has(food.id)
      ? { ...food, quantity: allocations.get(food.id) }
      : food),
    reservations
  };
}

export function enrichReservations(reservations, donations, orders = []) {
  const ordersById = new Map(orders.map(order => [order.id, order]));

  return reservations.map(reservation => {
    const food = donations.find(item => item.id === reservation.foodId);
    const order = ordersById.get(reservation.orderId);
    const reservationStatus = reservation.status || "awaiting_agent";
    const orderAccepted = ["accepted", "assigned"].includes(order?.status);
    const hasOtp = Boolean(reservation.otp);
    const status = reservationStatus === "accepted" ||
      (hasOtp && ["awaiting_agent", "agent_selected"].includes(reservationStatus)) ||
      (orderAccepted && ["awaiting_agent", "agent_selected"].includes(reservationStatus))
      ? "assigned"
      : reservationStatus;

    return {
      ...reservation,
      donorEmail: reservation.donorEmail || food?.donorEmail || "",
      donorName: reservation.donorName || food?.donor || "Food donor",
      recipientEmail: order?.recipientEmail || reservation.recipientEmail || "",
      recipientName: order?.recipientName || reservation.recipientName || "",
      status,
      assignedAgentEmail: reservation.assignedAgentEmail || order?.assignedAgentEmail || "",
      assignedAgentName: reservation.assignedAgentName || order?.assignedAgentName || "",
      agentEta: reservation.agentEta || order?.agentEta || "",
      otp: reservation.otp || "",
      tipAmount: Number(order?.tipAmount ?? reservation.tipAmount ?? 0),
      tipMethod: order?.tipMethod || reservation.tipMethod || "none",
      tipStatus: order?.tipStatus || reservation.tipStatus || "none",
      otpAvailableAt: order?.otpAvailableAt || reservation.otpAvailableAt || ""
    };
  });
}
