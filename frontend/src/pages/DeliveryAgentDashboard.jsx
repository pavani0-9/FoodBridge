import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  Truck
} from "lucide-react";
import { Link } from "react-router-dom";
import { api, getApiErrorMessage } from "../utils/api.js";
import "./DashboardPages.css";

function formatExpiry(delivery) {
  if (!delivery.expiryDate) return "Expiry not specified";
  const expiry = new Date(`${delivery.expiryDate}T${delivery.expiryTime || "23:59"}`);
  return Number.isNaN(expiry.getTime())
    ? "Expiry not specified"
    : expiry.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export default function DeliveryAgentDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const agentId = user?.id;
  const [deliveries, setDeliveries] = useState([]);
  const [codes, setCodes] = useState({});
  const [isLoading, setIsLoading] = useState(Boolean(agentId));
  const [activeAction, setActiveAction] = useState(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    if (!agentId) return () => { active = false; };

    api.get(`/api/deliveries/agent/${agentId}`)
      .then(({ data }) => {
        if (active) setDeliveries(data);
      })
      .catch(requestError => {
        if (active) {
          setError(getApiErrorMessage(requestError, "Unable to load assigned deliveries."));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [agentId]);

  const activeDeliveries = deliveries.filter(
    delivery => delivery.status !== "delivered"
  );
  const completedDeliveries = deliveries.filter(
    delivery => delivery.status === "delivered"
  );

  if (!user || user.role !== "deliveryAgent") {
    return (
      <main className="food-dashboard dashboard-access">
        <section className="dashboard-empty">
          <span className="dashboard-empty-icon"><Truck size={26} /></span>
          <h1>Sign in as a delivery agent</h1>
          <p>Register a delivery-agent account to view and complete assigned pickups.</p>
          <Link className="dashboard-button dashboard-button-primary" to="/register?role=deliveryAgent">
            Register as a delivery agent
          </Link>
        </section>
      </main>
    );
  }

  async function markArrived(delivery) {
    setError("");
    setFeedback(null);
    setActiveAction(delivery.id);
    try {
      await api.put(`/api/deliveries/${delivery.id}/arrive`, null, {
        params: { agentId }
      });
      setDeliveries(current => current.map(item => item.id === delivery.id
        ? { ...item, status: "arrived" }
        : item));
      setFeedback({ type: "success", message: "Arrival recorded. Ask the recipient for the OTP." });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to record arrival."));
    } finally {
      setActiveAction(null);
    }
  }

  async function completeDelivery(event, delivery) {
    event.preventDefault();
    const otp = (codes[delivery.id] || "").trim();
    if (!/^\d{6}$/.test(otp)) {
      setFeedback({ type: "error", message: "Enter the recipient's 6-digit delivery code." });
      return;
    }

    setError("");
    setFeedback(null);
    setActiveAction(delivery.id);
    try {
      await api.put(`/api/deliveries/${delivery.id}/complete`, null, {
        params: { agentId, otp }
      });
      setDeliveries(current => current.map(item => item.id === delivery.id
        ? { ...item, status: "delivered" }
        : item));
      setCodes(current => ({ ...current, [delivery.id]: "" }));
      setFeedback({ type: "success", message: `Delivery of ${delivery.foodName} confirmed.` });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to confirm delivery."));
    } finally {
      setActiveAction(null);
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
            <p>Record arrival, then verify the recipient&apos;s OTP to complete each handoff.</p>
          </div>
          <span className="panel-heading-icon delivery-heading-icon"><Truck size={20} /></span>
        </div>

        {error && <p className="dashboard-feedback error" role="alert">{error}</p>}
        {!agentId && (
          <p className="dashboard-feedback" role="status">
            Demo couriers are local-only. Register an agent account to receive backend assignments.
            {" "}<Link to="/register?role=deliveryAgent">Register here</Link>
          </p>
        )}
        {feedback && (
          <p className={`dashboard-feedback ${feedback.type}`} role="status">
            {feedback.type === "success" ? <CheckCircle2 size={17} /> : <Clock3 size={17} />}
            {feedback.message}
          </p>
        )}

        {isLoading ? <p>Loading assigned pickups...</p> : activeDeliveries.length ? (
          <div className="agent-delivery-list">
            {activeDeliveries.map(delivery => (
              <article className="agent-delivery-card" key={delivery.id}>
                <div className="agent-delivery-details">
                  <span className={`delivery-status status-${delivery.status}`}>
                    {delivery.status === "arrived" ? "At recipient" : "Ready for delivery"}
                  </span>
                  <h3>{delivery.quantity} kg {delivery.foodName}</h3>
                  <p><MapPin size={15} /> Pickup: {delivery.location}</p>
                  <p>Donor #{delivery.donorId} · Recipient #{delivery.recipientId}</p>
                  <small>Best before {formatExpiry(delivery)}</small>
                </div>
                {delivery.status === "assigned" ? (
                  <button
                    className="dashboard-button dashboard-button-primary"
                    type="button"
                    disabled={activeAction === delivery.id}
                    onClick={() => markArrived(delivery)}
                  >
                    <MapPin size={16} /> {activeAction === delivery.id
                      ? "Updating..."
                      : "Mark arrived"}
                  </button>
                ) : (
                  <form
                    className="otp-form"
                    onSubmit={event => completeDelivery(event, delivery)}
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
                    <button
                      className="dashboard-button dashboard-button-primary"
                      type="submit"
                      disabled={activeAction === delivery.id}
                    >
                      <CheckCircle2 size={16} /> Confirm delivery
                    </button>
                  </form>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty delivery-empty">
            <span className="dashboard-empty-icon"><Truck size={24} /></span>
            <h3>No pickups assigned yet</h3>
            <p>Recipient reservations assigned to you will appear here.</p>
          </div>
        )}

        {completedDeliveries.length > 0 && (
          <section className="completed-deliveries">
            <h3><CheckCircle2 size={17} /> Recently delivered</h3>
            {completedDeliveries.slice().reverse().map(delivery => (
              <div className="completed-delivery" key={delivery.id}>
                <span>{delivery.quantity} kg {delivery.foodName}</span>
                <small>Recipient #{delivery.recipientId} · {delivery.location}</small>
                <strong>Delivered</strong>
              </div>
            ))}
          </section>
        )}
      </section>
    </main>
  );
}
