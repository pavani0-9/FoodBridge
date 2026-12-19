import { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Leaf,
  MapPin,
  PackagePlus,
  Plus,
  Truck,
  Utensils
} from "lucide-react";
import { Link } from "react-router-dom";
import FoodImage from "../components/FoodImage.jsx";
import {
  createDeliveryOtp,
  createId,
  enrichReservations,
  getAvailableDeliveryAgents,
  getExpiryDate
} from "../utils/foodWorkflow.js";
import "./DashboardPages.css";

const emptyFood = {
  name: "",
  category: "Hot",
  quantity: "",
  location: "",
  manufactureDate: "",
  manufactureTime: "",
  expiryDate: "",
  expiryTime: ""
};

const foodCategories = ["Hot", "Cool", "Sweet", "Fruits", "Vegetables"];

function readDonations() {
  return JSON.parse(localStorage.getItem("foodDonations") || "[]");
}

function readDeliveryRequests() {
  const donations = readDonations();
  return enrichReservations(
    JSON.parse(localStorage.getItem("foodReservations") || "[]"),
    donations,
    JSON.parse(localStorage.getItem("foodOrders") || "[]")
  );
}

function readDeliveryAgents() {
  return getAvailableDeliveryAgents(
    JSON.parse(localStorage.getItem("foodUsers") || "[]")
  );
}

function getDeliveryStatus(status) {
  if (status === "delivered") return "Delivered";
  if (status === "assigned") return "Agent assigned";
  if (status === "agent_selected") return "Courier selected";
  return "Needs an agent";
}

function getOtpProgressMessage(request) {
  if (Number(request.tipAmount) <= 0) {
    return request.otp
      ? "OTP is shared in the recipient's reservations."
      : "Confirm this pickup to generate its OTP.";
  }
  if (request.otp) return "Courier payment is confirmed. The OTP is available to the recipient and agent.";
  if (request.tipStatus === "cash_reported") {
    return "Waiting for the courier to confirm cash receipt before starting the OTP timer.";
  }
  if (["cash_confirmed", "upi_demo"].includes(request.tipStatus)) {
    return request.otp
      ? "Courier payment is confirmed. The OTP is available to the recipient and agent."
      : "Payment is confirmed. The OTP will be available automatically within 5 seconds.";
  }
  return "The OTP will be generated after the courier tip is confirmed.";
}

export default function DonorDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const [food, setFood] = useState(emptyFood);
  const [donations, setDonations] = useState(readDonations);
  const [deliveryRequests, setDeliveryRequests] = useState(readDeliveryRequests);
  const [agents, setAgents] = useState(readDeliveryAgents);
  const [selectedAgents, setSelectedAgents] = useState({});
  const [formFeedback, setFormFeedback] = useState("");
  const [deliveryFeedback, setDeliveryFeedback] = useState("");

  useEffect(() => {
    function syncStoredData(event) {
      if (event.key === "foodDonations") setDonations(readDonations());
      if (event.key === "foodReservations") setDeliveryRequests(readDeliveryRequests());
      if (event.key === "foodOrders") setDeliveryRequests(readDeliveryRequests());
      if (event.key === "foodUsers") setAgents(readDeliveryAgents());
    }

    window.addEventListener("storage", syncStoredData);
    return () => window.removeEventListener("storage", syncStoredData);
  }, []);

  if (!user || user.role !== "donor") {
    return (
      <main className="food-dashboard dashboard-access">
        <section className="dashboard-empty">
          <span className="dashboard-empty-icon"><Leaf size={26} /></span>
          <h1>Sign in as a donor</h1>
          <p>Log in with a donor account to share food with your community.</p>
          <Link className="dashboard-button dashboard-button-primary" to="/login">
            Go to login
          </Link>
        </section>
      </main>
    );
  }

  const myDonations = donations.filter(item => item.donorEmail === user.email);
  const myDeliveryRequests = deliveryRequests.filter(
    item => item.donorEmail === user.email
  );
  const availableDonations = myDonations.filter(item => Number(item.quantity) > 0);
  const totalQuantity = availableDonations.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );
  const urgentDonations = availableDonations.filter(item => {
    const hoursRemaining = (getExpiryDate(item) - new Date()) / (60 * 60 * 1000);
    return hoursRemaining > 0 && hoursRemaining <= 24;
  });

  function updateFood(field, value) {
    setFood(current => ({ ...current, [field]: value }));
  }

  function addFood(event) {
    event.preventDefault();

    const newFood = {
      ...food,
      id: createId("food"),
      donor: user.name,
      donorEmail: user.email,
      quantity: Number(food.quantity),
      status: "Available"
    };
    const updated = [...donations, newFood];

    localStorage.setItem("foodDonations", JSON.stringify(updated));
    setDonations(updated);
    setFood(emptyFood);
    setFormFeedback(`${newFood.name} is now listed for your community.`);
  }

  function assignCourier(request) {
    const agent = agents.find(candidate =>
      candidate.email === (request.assignedAgentEmail || selectedAgents[request.id])
    );
    if (!agent) {
      setDeliveryFeedback("Choose a delivery agent before creating the pickup code.");
      return;
    }

    const tipPaymentRequired = Number(request.tipAmount) > 0;
    const confirmedAt = new Date().toISOString();
    const updatedRequests = deliveryRequests.map(item => {
      if (item.orderId !== request.orderId) return item;

      return {
        ...item,
        assignedAgentEmail: agent.email,
        assignedAgentName: agent.name,
        status: "assigned",
        otp: tipPaymentRequired
          ? ""
          : item.id === request.id ? createDeliveryOtp() : item.otp,
        assignedAt: confirmedAt
      };
    });

    localStorage.setItem("foodReservations", JSON.stringify(updatedRequests));
    const updatedOrders = JSON.parse(localStorage.getItem("foodOrders") || "[]")
      .map(order => order.id === request.orderId
        ? {
          ...order,
          status: order.status === "arrived" ? "arrived" : "assigned",
          assignedAt: confirmedAt
        }
        : order);
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setDeliveryRequests(updatedRequests);
    setDeliveryFeedback(tipPaymentRequired
      ? `Courier assigned for ${request.name}. The OTP will be generated after the courier tip is confirmed.`
      : `Pickup OTP sent to the recipient for ${request.name}.`);
  }

  return (
    <main className="food-dashboard">
      <section className="dashboard-welcome donor-welcome">
        <div>
          <span className="dashboard-eyebrow"><Leaf size={15} /> FOOD DONOR</span>
          <h1>Good food, <span>good things.</span></h1>
          <p>Hi {user.name || "there"} — share your extra food and make someone&apos;s day.</p>
        </div>
        <div className="welcome-illustration" aria-hidden="true">
          <span>🥗</span><span>🍊</span><span>🍞</span>
        </div>
      </section>

      <section className="dashboard-stats" aria-label="Your donation summary">
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon green"><PackagePlus size={19} /></span>
          <div><strong>{availableDonations.length}</strong><span>Active listings</span></div>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon peach"><Utensils size={19} /></span>
          <div><strong>{totalQuantity.toLocaleString()} kg</strong><span>Remaining stock</span></div>
        </article>
        <article className="dashboard-stat urgent-stat">
          <span className="dashboard-stat-icon lavender"><Clock3 size={19} /></span>
          <div><strong>{urgentDonations.length}</strong><span>Expiring in 24 hours</span></div>
        </article>
      </section>

      <div className="dashboard-columns donor-columns">
        <section className="dashboard-panel donation-form-panel">
          <div className="panel-heading">
            <div className="panel-heading-icon"><Plus size={19} /></div>
            <div>
              <span className="panel-kicker">MAKE A DIFFERENCE</span>
              <h2>Share a food listing</h2>
              <p>Add a few details so a neighbor can find it.</p>
            </div>
          </div>

          {formFeedback && (
            <p className="dashboard-feedback" role="status">
              <CheckCircle2 size={17} /> {formFeedback}
            </p>
          )}

          <form className="dashboard-form" onSubmit={addFood}>
            <label className="field-full">
              Food name
              <input
                type="text"
                placeholder="e.g. Vegetable biryani"
                required
                value={food.name}
                onChange={event => updateFood("name", event.target.value)}
              />
            </label>

            <fieldset className="field-full category-picker">
              <legend>Choose a category</legend>
              <div className="category-options">
                {foodCategories.map(category => (
                  <button
                    className={`category-option${food.category === category ? " is-selected" : ""}`}
                    key={category}
                    type="button"
                    aria-pressed={food.category === category}
                    onClick={() => updateFood("category", category)}
                  >
                    <span aria-hidden="true">
                      {category === "Hot" ? "🍲" : category === "Cool" ? "🍦" : category === "Sweet" ? "🍰" : category === "Fruits" ? "🍎" : "🥬"}
                    </span>
                    {category}
                  </button>
                ))}
              </div>
            </fieldset>

            <label>
              Quantity
              <span className="input-with-suffix">
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  placeholder="0.0"
                  required
                  value={food.quantity}
                  onChange={event => updateFood("quantity", event.target.value)}
                />
                <span>kg</span>
              </span>
            </label>
            <label>
              Pickup location
              <span className="input-with-icon">
                <MapPin size={16} />
                <input
                  type="text"
                  placeholder="Area or street"
                  required
                  value={food.location}
                  onChange={event => updateFood("location", event.target.value)}
                />
              </span>
            </label>

            <div className="field-full date-fields">
              <label>
                <span><CalendarDays size={15} /> Prepared date</span>
                <input
                  type="date"
                  required
                  value={food.manufactureDate}
                  onChange={event => updateFood("manufactureDate", event.target.value)}
                />
              </label>
              <label>
                <span><Clock3 size={15} /> Prepared time</span>
                <input
                  type="time"
                  required
                  value={food.manufactureTime}
                  onChange={event => updateFood("manufactureTime", event.target.value)}
                />
              </label>
              <label>
                <span><CalendarDays size={15} /> Best before</span>
                <input
                  type="date"
                  required
                  value={food.expiryDate}
                  onChange={event => updateFood("expiryDate", event.target.value)}
                />
              </label>
              <label>
                <span><Clock3 size={15} /> Best-before time</span>
                <input
                  type="time"
                  required
                  value={food.expiryTime}
                  onChange={event => updateFood("expiryTime", event.target.value)}
                />
              </label>
            </div>

            <button className="dashboard-button dashboard-button-primary field-full" type="submit">
              <PackagePlus size={18} /> Publish food listing
            </button>
          </form>
        </section>

        <section className="dashboard-panel donations-panel">
          <div className="panel-heading panel-heading-spread">
            <div>
              <span className="panel-kicker">YOUR COMMUNITY IMPACT</span>
              <h2>Your food inventory</h2>
              <p>Available quantity and freshness at a glance.</p>
            </div>
            <span className="listing-count">{availableDonations.length}</span>
          </div>

          {availableDonations.length > 0 ? (
            <div className="donation-list">
              {availableDonations.slice().reverse().map(item => {
                const hoursRemaining = (getExpiryDate(item) - new Date()) / (60 * 60 * 1000);
                const expired = hoursRemaining <= 0;
                const expiring = !expired && hoursRemaining <= 24;

                return (
                  <article
                    className={`donation-item${expiring ? " inventory-expiring" : ""}${expired ? " inventory-expired" : ""}`}
                    key={item.id}
                  >
                    <FoodImage
                      className="donation-image"
                      foodName={item.name}
                      category={item.category}
                    />
                    <div className="donation-item-copy">
                      <div className="donation-item-title">
                        <h3>{item.name}</h3>
                        <span className={`availability-pill${expiring ? " urgent-pill" : ""}${expired ? " expired-pill" : ""}`}>
                          {expired ? "Expired" : expiring ? "Expiring soon" : "Available"}
                        </span>
                      </div>
                      <p>{item.category} <span>·</span> {item.quantity} kg remaining</p>
                      <p><MapPin size={14} /> {item.location}</p>
                      <small>Best before {item.expiryDate} {item.expiryTime}</small>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty inline-empty">
              <span className="dashboard-empty-icon"><Utensils size={24} /></span>
              <h3>Your first listing starts here</h3>
              <p>When you publish a food listing, you&apos;ll see the remaining quantity here.</p>
            </div>
          )}
        </section>
      </div>

      <section className="dashboard-panel delivery-requests-panel">
        <div className="panel-heading panel-heading-spread">
          <div>
            <span className="panel-kicker">FROM RESERVATION TO DELIVERY</span>
            <h2>Delivery requests</h2>
            <p>Assign a delivery agent so recipients can receive their food.</p>
          </div>
          <span className="panel-heading-icon delivery-heading-icon"><Truck size={20} /></span>
        </div>

        {deliveryFeedback && (
          <p className="dashboard-feedback" role="status">
            <CheckCircle2 size={17} /> {deliveryFeedback}
          </p>
        )}

        {myDeliveryRequests.length > 0 ? (
          <div className="delivery-request-list">
            {myDeliveryRequests.slice().reverse().map(request => (
              <article className="delivery-request-card" key={request.id}>
                <div className="delivery-request-main">
                  <div className="delivery-request-title">
                    <div>
                      <span className={`delivery-status status-${request.status}`}>
                        {getDeliveryStatus(request.status)}
                      </span>
                      <h3>{request.quantity} kg {request.name}</h3>
                    </div>
                    <span className="delivery-order-location"><MapPin size={14} /> {request.location}</span>
                  </div>
                  <p>Recipient: {request.recipientName || request.recipientEmail}</p>
                  <p>Best before {request.expiryDate} {request.expiryTime}</p>
                  {request.status === "agent_selected" && (
                    <p className="delivery-info"><CheckCircle2 size={15} /> {request.assignedAgentName} selected by the recipient · {request.agentEta || "Available for pickup"}</p>
                  )}
                  {request.status === "assigned" && (
                    <p className="delivery-info"><CheckCircle2 size={15} /> {request.assignedAgentName} assigned. {getOtpProgressMessage(request)}</p>
                  )}
                  {request.status === "delivered" && (
                    <p className="delivery-info"><CheckCircle2 size={15} /> Delivered successfully.</p>
                  )}
                </div>

                {request.status === "agent_selected" && (
                  <div className="agent-assignment">
                    <p className="selected-agent-note">
                      <Truck size={16} /> {request.assignedAgentName} is ready for this pickup.
                    </p>
                    <button
                      className="dashboard-button dashboard-button-primary"
                      type="button"
                      onClick={() => assignCourier(request)}
                    >
                      <CheckCircle2 size={16} /> {Number(request.tipAmount) > 0
                        ? "Confirm courier assignment"
                        : "Generate OTP & notify recipient"}
                    </button>
                  </div>
                )}
                {request.status === "assigned" &&
                  Number(request.tipAmount) <= 0 &&
                  !request.otp && (
                    <div className="agent-assignment">
                      <button
                        className="dashboard-button dashboard-button-primary"
                        type="button"
                        onClick={() => assignCourier(request)}
                      >
                        <CheckCircle2 size={16} /> Generate OTP &amp; notify recipient
                      </button>
                    </div>
                )}

                {request.status === "awaiting_agent" && (
                  <div className="agent-assignment">
                    {agents.length > 0 ? (
                      <>
                        <label htmlFor={`agent-${request.id}`}>Choose a delivery agent</label>
                        <div>
                          <select
                            id={`agent-${request.id}`}
                            value={selectedAgents[request.id] || ""}
                            onChange={event => setSelectedAgents(current => ({
                              ...current,
                              [request.id]: event.target.value
                            }))}
                          >
                            <option value="">Select an agent</option>
                            {agents.map(agent => (
                              <option key={agent.email} value={agent.email}>{agent.name}</option>
                            ))}
                          </select>
                          <button
                            className="dashboard-button dashboard-button-primary"
                            type="button"
                            onClick={() => assignCourier(request)}
                          >
                            {Number(request.tipAmount) > 0
                              ? "Assign courier"
                              : "Assign courier & create OTP"}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="no-agents-message">
                        <span>No delivery agents have registered yet.</span>
                        <Link to="/register?role=deliveryAgent">Create an agent account</Link>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty delivery-empty">
            <span className="dashboard-empty-icon"><Truck size={24} /></span>
            <h3>No delivery requests yet</h3>
            <p>When someone reserves your food, assign a delivery agent here.</p>
          </div>
        )}
      </section>
    </main>
  );
}
