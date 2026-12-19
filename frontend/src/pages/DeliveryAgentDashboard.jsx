import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  Truck
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  enrichReservations,
  getExpiryDate,
  releaseDueDeliveryOtps
} from "../utils/foodWorkflow.js";
import {
  api,
  getApiErrorMessage,
  toWorkflowDelivery
} from "../utils/api.js";
import "./DashboardPages.css";

function readDeliveries(email) {
  const donations = JSON.parse(localStorage.getItem("foodDonations") || "[]");
  const orders = JSON.parse(localStorage.getItem("foodOrders") || "[]");
  return enrichReservations(
    JSON.parse(localStorage.getItem("foodReservations") || "[]"),
    donations,
    orders
  )
    .filter(item => item.assignedAgentEmail === email)
    .map(item => ({
      ...item,
      order: orders.find(order => order.id === item.orderId)
    }));
}

function readOrders() {
  return JSON.parse(localStorage.getItem("foodOrders") || "[]");
}

function formatExpiry(delivery) {
  const expiry = getExpiryDate(delivery);
  return Number.isNaN(expiry.getTime())
    ? "Expiry not specified"
    : expiry.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
      hour12: true
    });
}

export default function DeliveryAgentDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const userId = user?.id;
  const userEmail = user?.email;
  const [deliveries, setDeliveries] = useState(
    () => readDeliveries(user?.email)
  );
  const [orders, setOrders] = useState(readOrders);
  const [codes, setCodes] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    let active = true;
    if (!userId) return () => { active = false; };

    api.get(`/api/deliveries/agent/${userId}`)
      .then(({ data }) => {
        if (!active) return;
        const apiDeliveries = data.map(toWorkflowDelivery);
        const existingReservations = JSON.parse(
          localStorage.getItem("foodReservations") || "[]"
        );
        const existingOrders = readOrders();
        const deliveryIds = new Set(apiDeliveries.map(item => String(item.reservation.id)));
        const apiOrderIds = new Set(apiDeliveries.map(item => item.order.id));
        const mergedReservations = [
          ...existingReservations.filter(item =>
            item.assignedAgentEmail !== userEmail &&
            !deliveryIds.has(String(item.id))
          ),
          ...apiDeliveries.map(item => item.reservation)
        ];
        const mergedOrders = [
          ...existingOrders.filter(order =>
            order.assignedAgentEmail !== userEmail &&
            !apiOrderIds.has(order.id)
          ),
          ...apiDeliveries.map(item => item.order)
        ];
        localStorage.setItem("foodReservations", JSON.stringify(mergedReservations));
        localStorage.setItem("foodOrders", JSON.stringify(mergedOrders));
        setOrders(mergedOrders);
        setDeliveries(readDeliveries(userEmail));
      })
      .catch(requestError => {
        if (active) {
          setApiError(getApiErrorMessage(requestError, "Unable to load your assigned deliveries."));
        }
      });

    return () => { active = false; };
  }, [userEmail, userId]);

  useEffect(() => {
    function syncDeliveries(event) {
      if (event.key === "foodReservations") {
        setDeliveries(readDeliveries(user?.email));
      }
      if (event.key === "foodOrders") {
        setOrders(readOrders());
        setDeliveries(readDeliveries(user?.email));
      }
    }

    window.addEventListener("storage", syncDeliveries);
    return () => window.removeEventListener("storage", syncDeliveries);
  }, [user?.email]);

  useEffect(() => {
    const releaseTimes = orders
      .filter(order => Object.keys(order.pendingDeliveryOtps || {}).length > 0)
      .map(order => Date.parse(order.otpAvailableAt))
      .filter(Number.isFinite);
    if (releaseTimes.length === 0) return undefined;

    const timeoutId = window.setTimeout(() => {
      releaseDueDeliveryOtps();
      setOrders(readOrders());
      setDeliveries(readDeliveries(user?.email));
    }, Math.max(0, Math.min(...releaseTimes) - Date.now()));

    return () => window.clearTimeout(timeoutId);
  }, [orders, user?.email]);

  if (!user || user.role !== "deliveryAgent") {
    return (
      <main className="food-dashboard dashboard-access">
        <section className="dashboard-empty">
          <span className="dashboard-empty-icon"><Truck size={26} /></span>
          <h1>Sign in as a delivery agent</h1>
          <p>Log in with a delivery-agent account to view and complete assigned pickups.</p>
          <Link className="dashboard-button dashboard-button-primary" to="/login">
            Go to login
          </Link>
        </section>
      </main>
    );
  }

  const activeDeliveries = deliveries.filter(
    item => item.status === "assigned" || item.status === "agent_selected"
  );
  const completedDeliveries = deliveries.filter(item => item.status === "delivered");

  function saveDeliveryUpdate(apiDelivery) {
    const { reservation, order } = toWorkflowDelivery(apiDelivery);
    const allReservations = JSON.parse(
      localStorage.getItem("foodReservations") || "[]"
    );
    const existingReservation = allReservations.find(
      item => String(item.id) === String(reservation.id)
    );
    const orderId = existingReservation?.orderId || order.id;
    const updatedReservation = {
      ...existingReservation,
      ...reservation,
      orderId,
      otp: existingReservation?.otp || ""
    };
    const updatedReservations = existingReservation
      ? allReservations.map(item => String(item.id) === String(reservation.id)
        ? updatedReservation
        : item)
      : [...allReservations, updatedReservation];
    const allOrders = readOrders();
    const existingOrder = allOrders.find(item => item.id === orderId);
    const updatedOrder = {
      ...order,
      ...existingOrder,
      id: orderId,
      status: order.status
    };
    const updatedOrders = existingOrder
      ? allOrders.map(item => item.id === orderId ? updatedOrder : item)
      : [...allOrders, updatedOrder];

    localStorage.setItem("foodReservations", JSON.stringify(updatedReservations));
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setDeliveries(readDeliveries(userEmail));
    setOrders(updatedOrders);
  }

  async function markOrderArrived(delivery) {
    const allOrders = readOrders();
    const currentOrder = allOrders.find(order => order.id === delivery.orderId);
    if (!currentOrder) {
      setFeedback({
        type: "error",
        message: "This pickup has no matching order. Refresh the delivery list and try again."
      });
      return;
    }
    if (!["agent_selected", "assigned", "in_progress", "arrived"].includes(currentOrder.status) ||
      !(currentOrder.assignedAgentEmail || currentOrder.assignedAgentName)) {
      setFeedback({
        type: "error",
        message: "A courier must be selected for this pickup before arrival can be recorded."
      });
      return;
    }

    setApiError("");
    try {
      const { data } = await api.put(
        `/api/deliveries/${delivery.id}/arrive`,
        null,
        { params: { agentId: user.id } }
      );
      saveDeliveryUpdate(data);
      setFeedback({
        type: "success",
        message: "Arrival recorded. The recipient can now pay the courier tip."
      });
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, "Unable to record arrival."));
    }
  }

  function confirmCashTipReceived(orderId) {
    const allOrders = readOrders();
    const currentOrder = allOrders.find(order => order.id === orderId);
    if (!currentOrder || currentOrder.status !== "arrived" ||
      currentOrder.tipMethod !== "cash" || currentOrder.tipStatus !== "cash_reported") {
      setFeedback({
        type: "error",
        message: "The recipient must report the cash tip before you can confirm receipt."
      });
      return;
    }

    const confirmedAt = new Date();
    const updatedOrders = allOrders.map(order => order.id === orderId
      ? {
        ...order,
        tipStatus: "cash_confirmed",
        tipConfirmedAt: confirmedAt.toISOString()
      }
      : order);
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setOrders(updatedOrders);
    setDeliveries(readDeliveries(userEmail));
    setFeedback({
      type: "success",
      message: "Cash receipt confirmed. The delivery code remains unchanged."
    });
  }

  async function verifyDelivery(delivery) {
    const suppliedCode = (codes[delivery.id] || "").trim();
    if (!/^\d{6}$/.test(suppliedCode)) {
      setFeedback({
        type: "error",
        message: "Enter the 6-digit code the recipient shared with you."
      });
      return;
    }

    const allOrders = readOrders();
    const currentOrder = allOrders.find(order => order.id === delivery.orderId);
    if (currentOrder?.status !== "arrived") {
      setFeedback({
        type: "error",
        message: "Mark your arrival at the recipient before confirming the handoff."
      });
      return;
    }
    setApiError("");
    try {
      const { data } = await api.put(
        `/api/deliveries/${delivery.id}/complete`,
        null,
        { params: { agentId: user.id, otp: suppliedCode } }
      );
      saveDeliveryUpdate(data);
      setCodes(currentCodes => ({ ...currentCodes, [delivery.id]: "" }));
      setFeedback({
        type: "success",
        message: `Delivery of ${delivery.name} is confirmed.`
      });
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, "Unable to confirm this delivery."));
    }
  }

  return (
    <main className="food-dashboard">
      <section className="dashboard-welcome agent-welcome">
        <div>
          <span className="dashboard-eyebrow"><Truck size={15} /> DELIVERY PARTNER</span>
          <h1>Every delivery <span>brings us closer.</span></h1>
          <p>Welcome, {user.name || "there"} — your assigned pickups and handoffs are here.</p>
        </div>
        <div className="welcome-illustration" aria-hidden="true">
          <span>🥡</span><span>🚲</span><span>💚</span>
        </div>
      </section>

      <section className="dashboard-stats" aria-label="Delivery summary">
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon green"><Truck size={19} /></span>
          <div><strong>{activeDeliveries.length}</strong><span>Pickups to deliver</span></div>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon peach"><PackageCheck size={19} /></span>
          <div><strong>{completedDeliveries.length}</strong><span>Delivered</span></div>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon lavender"><Clock3 size={19} /></span>
          <div><strong>{deliveries.length}</strong><span>Total assigned</span></div>
        </article>
      </section>

      <section className="dashboard-panel agent-deliveries-panel">
        <div className="panel-heading panel-heading-spread">
          <div>
            <span className="panel-kicker">YOUR DELIVERY ROUTE</span>
            <h2>Assigned pickups</h2>
            <p>Collect each item from its donor, then confirm the handoff with the recipient&apos;s OTP.</p>
          </div>
          <span className="panel-heading-icon delivery-heading-icon"><Truck size={20} /></span>
        </div>

        {feedback && (
          <p className={`dashboard-feedback ${feedback.type}`} role="status">
            {feedback.type === "success" ? <CheckCircle2 size={17} /> : <Clock3 size={17} />}
            {feedback.message}
          </p>
        )}
        {apiError && <p className="dashboard-feedback error" role="alert">{apiError}</p>}

        {activeDeliveries.length > 0 ? (
          <div className="agent-delivery-list">
            {activeDeliveries.map(delivery => {
              const order = orders.find(item => item.id === delivery.orderId) || delivery.order;
              const orderTipDelivery = activeDeliveries.find(
                item => item.orderId === delivery.orderId
              );
              const showOrderTip = orderTipDelivery?.id === delivery.id;
              const waitingForOtpMessage = order?.tipStatus === "cash_reported"
                ? "Waiting for you to confirm that you received the cash tip."
                : "Ask the recipient for the code shown in their reservation.";

              return (
              <article className="agent-delivery-card" key={delivery.id}>
                <div className="agent-delivery-details">
                  <span className={`delivery-status status-${delivery.status}`}>
                    {delivery.status === "assigned"
                      ? order?.status === "arrived"
                        ? "At recipient"
                        : "Ready for delivery"
                      : order?.tipStatus === "cash_reported"
                        ? "Confirm cash receipt"
                        : ["cash_confirmed", "upi_demo"].includes(order?.tipStatus)
                          ? "At recipient"
                          : "Courier selected"}
                  </span>
                  <h3>{delivery.quantity} kg {delivery.name}</h3>
                  <p><MapPin size={15} /> Pickup: {delivery.location}</p>
                  <p>Donor: {delivery.donorName}</p>
                  <p>Recipient: {delivery.recipientName || delivery.recipientEmail}</p>
                  {showOrderTip && Number(order?.tipAmount) > 0 && (
                    <p className="agent-tip-summary">
                      Recipient tip: ₹{order.tipAmount} · {order.tipStatus === "cash_reported"
                        ? "Cash reported"
                        : ["cash_confirmed", "cash_collected"].includes(order.tipStatus)
                          ? "Cash received"
                          : order.tipStatus === "upi_demo"
                            ? `${order.tipMethod} demo only`
                            : "Pay when courier arrives"}
                    </p>
                  )}
                  <small>Best before {formatExpiry(delivery)}</small>
                </div>
                {delivery.status === "agent_selected" && order?.status !== "arrived" ? (
                  <div className="agent-arrival-action">
                    <p>Confirm arrival when you reach the recipient.</p>
                    <button
                      className="dashboard-button dashboard-button-primary"
                      type="button"
                      onClick={() => markOrderArrived(delivery)}
                    >
                      <MapPin size={16} /> Mark arrived at recipient
                    </button>
                  </div>
                ) : delivery.status === "assigned" && order?.status !== "arrived" ? (
                  <div className="agent-arrival-action">
                    <p>The recipient pays the optional tip when you arrive.</p>
                    <button
                      className="dashboard-button dashboard-button-primary"
                      type="button"
                      onClick={() => markOrderArrived(delivery)}
                    >
                      <MapPin size={16} /> Mark arrived at recipient
                    </button>
                  </div>
                ) : showOrderTip && order?.tipStatus === "cash_reported" ? (
                  <div className="agent-arrival-action">
                    <p>The recipient reported handing over ₹{order.tipAmount} cash. Confirm receipt to update the tip status.</p>
                    <button
                      className="dashboard-button dashboard-button-primary"
                      type="button"
                      onClick={() => confirmCashTipReceived(order.id)}
                    >
                      <CheckCircle2 size={16} /> Confirm cash tip received
                    </button>
                  </div>
                ) : delivery.status === "assigned" ? (
                  <form
                    className="otp-form"
                    onSubmit={event => {
                      event.preventDefault();
                      verifyDelivery(delivery);
                    }}
                  >
                    <label htmlFor={`otp-${delivery.id}`}>Recipient&apos;s 6-digit OTP</label>
                    <input
                      id={`otp-${delivery.id}`}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      value={codes[delivery.id] || ""}
                      onChange={event => setCodes(current => ({
                        ...current,
                        [delivery.id]: event.target.value.replace(/\D/g, "").slice(0, 6)
                      }))}
                    />
                    <button className="dashboard-button dashboard-button-primary" type="submit">
                      <CheckCircle2 size={16} /> Confirm delivery
                    </button>
                  </form>
                ) : (
                  <div className="agent-waiting-otp">
                    <Clock3 size={18} />
                    <span>{waitingForOtpMessage}</span>
                  </div>
                )}
              </article>
            );})}
          </div>
        ) : (
          <div className="dashboard-empty delivery-empty">
            <span className="dashboard-empty-icon"><Truck size={24} /></span>
            <h3>No pickups assigned yet</h3>
            <p>When a donor assigns you a pickup, it will appear here with the collection and handoff details.</p>
          </div>
        )}

        {completedDeliveries.length > 0 && (
          <section className="completed-deliveries">
            <h3><CheckCircle2 size={17} /> Recently delivered</h3>
            {completedDeliveries.slice().reverse().map(delivery => (
              <div className="completed-delivery" key={delivery.id}>
                <span>{delivery.quantity} kg {delivery.name}</span>
                <small>{delivery.recipientName} · {delivery.location}</small>
                <strong>Delivered</strong>
              </div>
            ))}
          </section>
        )}
      </section>
    </main>
  );
}
