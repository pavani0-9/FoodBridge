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
  createPendingDeliveryOtps,
  DELIVERY_OTP_DELAY_MS,
  enrichReservations,
  getExpiryDate,
  releaseDueDeliveryOtps
} from "../utils/foodWorkflow.js";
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
    : expiry.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export default function DeliveryAgentDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const [deliveries, setDeliveries] = useState(
    () => readDeliveries(user?.email)
  );
  const [orders, setOrders] = useState(readOrders);
  const [codes, setCodes] = useState({});
  const [feedback, setFeedback] = useState(null);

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

  function markOrderArrived(delivery) {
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

    const updatedOrders = allOrders.map(order => order.id === delivery.orderId
      ? {
        ...order,
        status: "arrived",
        arrivedAt: order.arrivedAt || new Date().toISOString()
      }
      : order);
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setOrders(updatedOrders);
    setFeedback({
      type: "success",
      message: "Arrival recorded. The recipient can now pay the courier tip."
    });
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
    const reservations = JSON.parse(localStorage.getItem("foodReservations") || "[]");
    const clearedReservations = reservations.map(reservation =>
      reservation.orderId === orderId && reservation.status !== "delivered"
        ? { ...reservation, otp: "" }
        : reservation
    );
    const updatedOrders = allOrders.map(order => order.id === orderId
      ? {
        ...order,
        tipStatus: "cash_confirmed",
        tipConfirmedAt: confirmedAt.toISOString(),
        pendingDeliveryOtps: createPendingDeliveryOtps(clearedReservations, orderId),
        otpAvailableAt: new Date(
          confirmedAt.getTime() + DELIVERY_OTP_DELAY_MS
        ).toISOString()
      }
      : order);
    localStorage.setItem("foodReservations", JSON.stringify(clearedReservations));
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setOrders(updatedOrders);
    setDeliveries(readDeliveries(user?.email));
    setFeedback({
      type: "success",
      message: "Cash receipt confirmed. The OTP will be available automatically within 5 seconds."
    });
  }

  function verifyDelivery(delivery) {
    const suppliedCode = (codes[delivery.id] || "").trim();
    if (!/^\d{6}$/.test(suppliedCode)) {
      setFeedback({
        type: "error",
        message: "Enter the 6-digit code the recipient shared with you."
      });
      return;
    }

    const donations = JSON.parse(localStorage.getItem("foodDonations") || "[]");
    const allOrders = readOrders();
    const allReservations = enrichReservations(
      JSON.parse(localStorage.getItem("foodReservations") || "[]"),
      donations,
      allOrders
    );
    const current = allReservations.find(item => item.id === delivery.id);
    if (!current || current.status !== "assigned" ||
      current.assignedAgentEmail !== user.email) {
      setDeliveries(readDeliveries(user.email));
      setFeedback({
        type: "error",
        message: "This pickup is no longer assigned to you. The delivery list has been refreshed."
      });
      return;
    }
    if (!current.otp) {
      setFeedback({
        type: "error",
        message: "The OTP is not available yet. It will appear within 5 seconds after payment confirmation."
      });
      return;
    }
    if (current.otp !== suppliedCode) {
      setFeedback({
        type: "error",
        message: "That code does not match. Ask the recipient to check their reservation."
      });
      return;
    }

    const currentOrder = allOrders.find(order => order.id === current.orderId);
    if (currentOrder?.status !== "arrived") {
      setFeedback({
        type: "error",
        message: "Mark your arrival at the recipient before confirming the handoff."
      });
      return;
    }
    if (Number(currentOrder.tipAmount) > 0) {
      const cashTipConfirmed = currentOrder.tipMethod === "cash" &&
        currentOrder.tipStatus === "cash_confirmed";
      const onlineTipRecorded = currentOrder.tipMethod !== "cash" &&
        currentOrder.tipStatus === "upi_demo";
      if (!cashTipConfirmed && !onlineTipRecorded) {
        setFeedback({
          type: "error",
          message: "The recipient must record the courier tip payment before delivery confirmation."
        });
        return;
      }
    }

    const deliveredAt = new Date().toISOString();
    const updatedReservations = allReservations.map(item =>
      item.id === delivery.id
        ? { ...item, status: "delivered", otp: "", deliveredAt }
        : item
    );
    const isCashTip = currentOrder?.tipMethod === "cash" &&
      Number(currentOrder.tipAmount) > 0 &&
      currentOrder.tipStatus === "cash_confirmed";
    const updatedOrders = allOrders.map(order => {
      if (order.id !== current.orderId) return order;
      const orderShipments = updatedReservations.filter(
        item => item.orderId === order.id
      );
      return {
        ...order,
        status: orderShipments.every(item => item.status === "delivered")
          ? "delivered"
          : order.status === "arrived"
            ? "arrived"
            : "in_progress",
        tipStatus: isCashTip
          ? "cash_collected"
          : order.tipStatus
      };
    });
    localStorage.setItem("foodReservations", JSON.stringify(updatedReservations));
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setDeliveries(readDeliveries(user.email));
    setOrders(updatedOrders);
    setCodes(currentCodes => ({ ...currentCodes, [delivery.id]: "" }));
    setFeedback({
      type: "success",
      message: `Delivery of ${delivery.name} is confirmed.`
    });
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
                : ["cash_confirmed", "upi_demo"].includes(order?.tipStatus)
                  ? delivery.otp
                    ? "OTP ready. Enter the code the recipient shares with you."
                    : "Payment confirmed. The OTP will be available automatically within 5 seconds."
                  : Number(order?.tipAmount) > 0
                    ? "Waiting for the recipient to complete courier tip payment."
                    : "Waiting for the donor to confirm this pickup.";

              return (
              <article className="agent-delivery-card" key={delivery.id}>
                <div className="agent-delivery-details">
                  <span className={`delivery-status status-${delivery.status}`}>
                    {delivery.status === "assigned"
                      ? order?.status === "arrived"
                        ? delivery.otp ? "OTP ready" : "At recipient"
                        : "Ready for delivery"
                      : order?.tipStatus === "cash_reported"
                        ? "Confirm cash receipt"
                        : ["cash_confirmed", "upi_demo"].includes(order?.tipStatus)
                          ? delivery.otp ? "OTP ready" : "OTP in 5 seconds"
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
                    <p>You can confirm arrival before payment. The OTP is released after payment is confirmed.</p>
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
                    <p>The recipient reported handing over ₹{order.tipAmount} cash. Confirm receipt to start the 5-second OTP timer.</p>
                    <button
                      className="dashboard-button dashboard-button-primary"
                      type="button"
                      onClick={() => confirmCashTipReceived(order.id)}
                    >
                      <CheckCircle2 size={16} /> Confirm cash tip received
                    </button>
                  </div>
                ) : delivery.status === "assigned" && order?.status === "arrived" && !delivery.otp ? (
                  <div className="agent-waiting-otp">
                    <Clock3 size={18} />
                    <span>{waitingForOtpMessage}</span>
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
