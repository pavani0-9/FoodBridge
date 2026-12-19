import { useEffect, useState } from "react";
import {
  Apple,
  Banknote,
  CheckCircle2,
  Clock3,
  CreditCard,
  Heart,
  MapPin,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  Soup,
  Truck,
  Utensils
} from "lucide-react";
import { Link } from "react-router-dom";
import FoodImage from "../components/FoodImage.jsx";
import {
  allocateFoodReservation,
  createPendingDeliveryOtps,
  DELIVERY_OTP_DELAY_MS,
  enrichReservations,
  getAvailableDeliveryAgents,
  getExpiryDate,
  groupAvailableFoods,
  releaseDueDeliveryOtps,
  tipPaymentMethods
} from "../utils/foodWorkflow.js";
import "./DashboardPages.css";

const categories = ["All", "Hot", "Cool", "Sweet", "Fruits", "Vegetables"];

function readDonations() {
  return JSON.parse(localStorage.getItem("foodDonations") || "[]");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function readReservations(email) {
  const recipientEmail = normalizeEmail(email);
  if (!recipientEmail) return [];

  return enrichReservations(
    JSON.parse(localStorage.getItem("foodReservations") || "[]"),
    readDonations(),
    JSON.parse(localStorage.getItem("foodOrders") || "[]")
  ).filter(item => normalizeEmail(item.recipientEmail) === recipientEmail);
}

function readOrders(email) {
  const recipientEmail = normalizeEmail(email);
  if (!recipientEmail) return [];

  return JSON.parse(localStorage.getItem("foodOrders") || "[]")
    .filter(order => normalizeEmail(order.recipientEmail) === recipientEmail);
}

function formatExpiry(food) {
  const expiry = getExpiryDate(food);
  return Number.isNaN(expiry.getTime())
    ? "Expiry not specified"
    : expiry.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

function groupReservations(reservations, orders) {
  const groups = new Map();
  const ordersById = new Map(orders.map(order => [order.id, order]));
  reservations.forEach(item => {
    const key = item.orderId || `legacy-${item.id}`;
    if (!groups.has(key)) {
      const order = ordersById.get(key);
      groups.set(key, {
        id: key,
        name: item.name,
        location: item.location,
        category: item.category,
        shipments: [],
        quantity: 0,
        status: order?.status || "agent_selected",
        assignedAgentName: order?.assignedAgentName || item.assignedAgentName,
        assignedAgentEmail: order?.assignedAgentEmail || item.assignedAgentEmail,
        agentEta: order?.agentEta || item.agentEta,
        tipAmount: Number(order?.tipAmount || 0),
        tipMethod: order?.tipMethod || "none",
        tipStatus: order?.tipStatus || "none",
        otpAvailableAt: order?.otpAvailableAt || "",
        otpReleasedAt: order?.otpReleasedAt || ""
      });
    }

    const group = groups.get(key);
    group.shipments.push(item);
    group.quantity += Number(item.quantity || 0);
  });
  return Array.from(groups.values());
}

function getShipmentStatus(status, tipStatus, hasOtp) {
  if (status === "delivered") return "Delivered";
  if (!hasOtp && tipStatus === "cash_reported") return "Waiting for cash confirmation";
  if (!hasOtp && ["cash_confirmed", "upi_demo"].includes(tipStatus)) return "OTP available in 5 sec";
  if (status === "assigned") return "Agent assigned";
  if (status === "agent_selected") return "Courier selected";
  return "Waiting for agent";
}

export default function RecipientDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const [foods, setFoods] = useState(readDonations);
  const [selectedFoods, setSelectedFoods] = useState(
    () => readReservations(user?.email)
  );
  const [orders, setOrders] = useState(() => readOrders(user?.email));
  const [agents, setAgents] = useState(() =>
    getAvailableDeliveryAgents(JSON.parse(localStorage.getItem("foodUsers") || "[]"))
  );
  const [required, setRequired] = useState({});
  const [selectedAgents, setSelectedAgents] = useState({});
  const [tipAmounts, setTipAmounts] = useState({});
  const [tipMethodsByOrder, setTipMethodsByOrder] = useState({});
  const [location, setLocation] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [activeTab, setActiveTab] = useState("available");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    function syncStoredData(event) {
      if (event.key === "foodDonations") {
        setFoods(JSON.parse(event.newValue || "[]"));
      }
      if (event.key === "foodReservations") {
        setSelectedFoods(readReservations(user?.email));
      }
      if (event.key === "foodOrders") {
        setOrders(readOrders(user?.email));
        setSelectedFoods(readReservations(user?.email));
      }
      if (event.key === "foodUsers") {
        setAgents(getAvailableDeliveryAgents(
          JSON.parse(event.newValue || "[]")
        ));
      }
    }

    window.addEventListener("storage", syncStoredData);
    return () => window.removeEventListener("storage", syncStoredData);
  }, [user?.email]);

  useEffect(() => {
    const releaseTimes = orders
      .filter(order => Object.keys(order.pendingDeliveryOtps || {}).length > 0)
      .map(order => Date.parse(order.otpAvailableAt))
      .filter(Number.isFinite);
    if (releaseTimes.length === 0) return undefined;

    const timeoutId = window.setTimeout(() => {
      releaseDueDeliveryOtps();
      setOrders(readOrders(user?.email));
      setSelectedFoods(readReservations(user?.email));
    }, Math.max(0, Math.min(...releaseTimes) - Date.now()));

    return () => window.clearTimeout(timeoutId);
  }, [orders, user?.email]);

  if (!user || user.role !== "recipient") {
    return (
      <main className="food-dashboard dashboard-access">
        <section className="dashboard-empty">
          <span className="dashboard-empty-icon"><Heart size={26} /></span>
          <h1>Sign in to find food</h1>
          <p>Log in with a recipient account to find and reserve food nearby.</p>
          <Link className="dashboard-button dashboard-button-primary" to="/login">
            Go to login
          </Link>
        </section>
      </main>
    );
  }

  const locations = [...new Set(
    foods.map(food => food.location?.trim()).filter(Boolean)
  )];
  const availableGroups = groupAvailableFoods(foods);
  const filteredGroups = availableGroups.filter(food => {
    const queryMatches = `${food.name} ${food.category} ${food.location}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const locationMatches = !location ||
      food.location?.trim().toLowerCase() === location.toLowerCase();
    const categoryMatches = category === "All" || food.category === category;

    return queryMatches && locationMatches && categoryMatches;
  });
  const expiringSoon = filteredGroups.filter(
    food => (food.earliestExpiry - new Date()) / (60 * 60 * 1000) <= 24
  );
  const reservationOrders = groupReservations(selectedFoods, orders);

  function recordTipPayment(orderId) {
    const method = tipMethodsByOrder[orderId] || "cash";
    const allOrders = JSON.parse(localStorage.getItem("foodOrders") || "[]");
    const currentOrder = allOrders.find(order => order.id === orderId);

    if (!currentOrder || currentOrder.status !== "arrived") {
      setFeedback({
        type: "error",
        message: "Tip payment is available after the courier marks arrival."
      });
      return;
    }
    if (["cash_reported", "cash_confirmed", "cash_collected", "upi_demo"]
      .includes(currentOrder.tipStatus)) {
      setFeedback({
        type: "error",
        message: "This tip payment is already recorded. The OTP timer will not be restarted."
      });
      return;
    }
    if (Number(currentOrder.tipAmount) <= 0 ||
      !tipPaymentMethods.some(candidate => candidate.id === method)) {
      setFeedback({
        type: "error",
        message: "Choose a valid tip payment method."
      });
      return;
    }

    const paymentConfirmedAt = new Date();
    const allReservations = JSON.parse(localStorage.getItem("foodReservations") || "[]");
    const clearedReservations = allReservations.map(reservation =>
      reservation.orderId === orderId && reservation.status !== "delivered"
        ? { ...reservation, otp: "" }
        : reservation
    );
    const updatedOrders = allOrders.map(order => order.id === orderId
      ? {
        ...order,
        tipMethod: method,
        tipStatus: method === "cash" ? "cash_reported" : "upi_demo",
        tipPaidAt: paymentConfirmedAt.toISOString(),
        ...(method === "cash" ? {} : {
          pendingDeliveryOtps: createPendingDeliveryOtps(clearedReservations, orderId),
          otpAvailableAt: new Date(
            paymentConfirmedAt.getTime() + DELIVERY_OTP_DELAY_MS
          ).toISOString()
        })
      }
      : order);
    localStorage.setItem("foodReservations", JSON.stringify(clearedReservations));
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setOrders(readOrders(user.email));
    setSelectedFoods(readReservations(user.email));
    setFeedback({
      type: "success",
      message: method === "cash"
        ? "Cash tip recorded. The courier must confirm receipt before the OTP timer starts."
        : "Demo UPI payment recorded. The OTP will appear automatically within 5 seconds."
    });
  }

  function markCourierArrived(orderId) {
    const allOrders = JSON.parse(localStorage.getItem("foodOrders") || "[]");
    const currentOrder = allOrders.find(order => order.id === orderId);

    if (!currentOrder ||
      !["agent_selected", "assigned", "in_progress", "arrived"].includes(currentOrder.status) ||
      !(currentOrder.assignedAgentEmail || currentOrder.assignedAgentName)) {
      setFeedback({
        type: "error",
        message: "Payment opens after a courier has been selected for this order."
      });
      return;
    }

    const updatedOrders = allOrders.map(order => order.id === orderId
      ? {
        ...order,
        status: "arrived",
        arrivedAt: order.arrivedAt || new Date().toISOString()
      }
      : order);
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setOrders(readOrders(user.email));
  }

  function reserveFood(food) {
    const amount = Number(required[food.key]);
    if (!amount || amount <= 0 || amount > food.quantity) {
      setFeedback({
        type: "error",
        message: "Enter a quantity greater than 0 and no more than the amount available."
      });
      return;
    }

    const agent = agents.find(candidate =>
      candidate.email === (selectedAgents[food.key] || agents[0]?.email)
    );
    if (!agent) {
      setFeedback({
        type: "error",
        message: "No delivery courier is available. Refresh the courier list and try again."
      });
      return;
    }

    const tipAmount = Number(tipAmounts[food.key] || 0);
    if (!Number.isFinite(tipAmount) || tipAmount < 0 || tipAmount > 500) {
      setFeedback({
        type: "error",
        message: "Tip must be between ₹0 and ₹500."
      });
      return;
    }

    const allDonations = readDonations();
    const allocation = allocateFoodReservation(
      allDonations,
      food.key,
      amount,
      user,
      {
        agent,
        tipAmount
      }
    );
    if (!allocation) {
      setFoods(allDonations);
      setFeedback({
        type: "error",
        message: "That amount is no longer available. The food list has been refreshed."
      });
      return;
    }

    const allReservations = JSON.parse(
      localStorage.getItem("foodReservations") || "[]"
    );
    const updatedReservations = [...allReservations, ...allocation.reservations];
    const allOrders = JSON.parse(localStorage.getItem("foodOrders") || "[]");
    const updatedOrders = [...allOrders, allocation.order];
    localStorage.setItem("foodDonations", JSON.stringify(allocation.donations));
    localStorage.setItem("foodReservations", JSON.stringify(updatedReservations));
    localStorage.setItem("foodOrders", JSON.stringify(updatedOrders));
    setFoods(allocation.donations);
    setSelectedFoods(current => [...current, ...allocation.reservations]);
    setOrders(current => [...current, allocation.order]);
    setRequired(current => ({ ...current, [food.key]: "" }));
    setFeedback({
      type: "success",
      message: `${agent.name} is selected. The OTP will be available after courier payment is confirmed.`
    });
    setActiveTab("reserved");
  }

  const expiringSoonKeys = new Set(expiringSoon.map(food => food.key));
  const reservedQuantity = selectedFoods.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  return (
    <main className="food-dashboard">
      <section className="dashboard-welcome recipient-welcome">
        <div>
          <span className="dashboard-eyebrow"><Apple size={15} /> FOOD FOR YOUR COMMUNITY</span>
          <h1>A good meal is <span>closer than you think.</span></h1>
          <p>Welcome, {user.name || "there"} — discover fresh food shared by people nearby.</p>
        </div>
        <div className="welcome-illustration recipient-illustration" aria-hidden="true">
          <span>🍎</span><span>🥕</span><span>🥖</span>
        </div>
      </section>

      <section className="dashboard-stats recipient-stats" aria-label="Food availability">
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon green"><ShoppingBasket size={19} /></span>
          <div><strong>{availableGroups.length}</strong><span>Listings nearby</span></div>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon peach"><Clock3 size={19} /></span>
          <div><strong>{expiringSoon.length}</strong><span>Expiring soon</span></div>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon lavender"><Heart size={19} /></span>
          <div><strong>{reservedQuantity} kg</strong><span>Food you reserved</span></div>
        </article>
      </section>

      <section className="dashboard-panel marketplace-panel">
        <div className="marketplace-heading">
          <div>
            <span className="panel-kicker">A LITTLE KINDNESS, CLOSE BY</span>
            <h2>Find something fresh</h2>
            <p>Listings combine the same food from the same location.</p>
          </div>
          <div className="marketplace-mark"><Soup size={24} /></div>
        </div>

        {feedback && (
          <p className={`dashboard-feedback ${feedback.type}`} role="status">
            {feedback.type === "success" ? <CheckCircle2 size={17} /> : <SlidersHorizontal size={17} />}
            {feedback.message}
          </p>
        )}

        <div className="marketplace-tabs" role="tablist" aria-label="Food lists">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "available"}
            className={activeTab === "available" ? "is-active" : ""}
            onClick={() => setActiveTab("available")}
          >
            Available food <span>{availableGroups.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "reserved"}
            className={activeTab === "reserved" ? "is-active" : ""}
            onClick={() => setActiveTab("reserved")}
          >
            My reservations <span>{reservationOrders.length}</span>
          </button>
        </div>

        {activeTab === "available" ? (
          <>
            <div className="marketplace-filters">
              <label className="dashboard-search">
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Search food or location"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </label>
              <label className="location-select">
                <MapPin size={16} />
                <select value={location} onChange={event => setLocation(event.target.value)}>
                  <option value="">All locations</option>
                  {locations.map(place => <option key={place} value={place}>{place}</option>)}
                </select>
              </label>
            </div>

            <div className="category-filter" aria-label="Filter by food category">
              {categories.map(item => (
                <button
                  className={category === item ? "is-active" : ""}
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item === "All" ? "All food" : item}
                </button>
              ))}
            </div>

            {filteredGroups.length > 0 ? (
              <div className="marketplace-grid">
                {filteredGroups.map(food => (
                  <article className="market-food-card" key={food.key}>
                    <div className="market-food-photo">
                      <FoodImage
                        className="market-food-image"
                        foodName={food.name}
                        category={food.category}
                      />
                      {expiringSoonKeys.has(food.key) && (
                        <span className="expiring-badge"><Clock3 size={13} /> Expiring soon</span>
                      )}
                      <span className="food-category-label">{food.category}</span>
                    </div>
                    <div className="market-food-content">
                      <div className="market-food-title">
                        <div>
                          <h3>{food.name}</h3>
                          <p><MapPin size={14} /> {food.location || "Location not specified"}</p>
                        </div>
                        <span className="quantity-badge">{food.quantity} kg</span>
                      </div>
                      <p className="food-contribution">
                        Shared by {food.donorCount} {food.donorCount === 1 ? "donor" : "donors"}
                      </p>
                      <p className="food-expiry">
                        <Clock3 size={14} /> Soonest expiry: {food.earliestExpiry.toLocaleString([], {
                          dateStyle: "medium",
                          timeStyle: "short"
                        })}
                      </p>
                      <div className="checkout-options">
                        <label className="checkout-label" htmlFor={`courier-${encodeURIComponent(food.key)}`}>
                          <Truck size={15} /> Choose a delivery partner
                        </label>
                        <select
                          id={`courier-${encodeURIComponent(food.key)}`}
                          className="checkout-select"
                          value={selectedAgents[food.key] || agents[0]?.email || ""}
                          onChange={event => setSelectedAgents(current => ({
                            ...current,
                            [food.key]: event.target.value
                          }))}
                        >
                          {agents.map(agent => (
                            <option key={agent.email} value={agent.email}>
                              {agent.name} · ★ {agent.rating} · {agent.eta}
                            </option>
                          ))}
                        </select>
                        <span className="courier-availability">
                          <span /> Couriers available for {food.location}
                        </span>

                        <div className="tip-heading">
                          <span><Heart size={14} /> Add an optional courier tip</span>
                          <small>Goes to {agents.find(agent =>
                            agent.email === (selectedAgents[food.key] || agents[0]?.email)
                          )?.name || "your courier"}</small>
                        </div>
                        <div className="tip-presets" aria-label="Choose a tip amount">
                          {[0, 10, 20, 50].map(amount => (
                            <button
                              className={Number(tipAmounts[food.key] || 0) === amount ? "is-selected" : ""}
                              key={amount}
                              type="button"
                              aria-pressed={Number(tipAmounts[food.key] || 0) === amount}
                              onClick={() => setTipAmounts(current => ({
                                ...current,
                                [food.key]: String(amount)
                              }))}
                            >
                              {amount === 0 ? "No tip" : `₹${amount}`}
                            </button>
                          ))}
                          <label className="custom-tip">
                            Other ₹
                            <input
                              type="number"
                              min="1"
                              max="500"
                              step="1"
                              placeholder="Custom"
                              value={[0, 10, 20, 50].includes(Number(tipAmounts[food.key] || 0))
                                ? ""
                                : tipAmounts[food.key] || ""}
                              onChange={event => setTipAmounts(current => ({
                                ...current,
                                [food.key]: event.target.value
                              }))}
                            />
                          </label>
                        </div>
                        {Number(tipAmounts[food.key] || 0) > 0 && (
                        <p className="tip-disclaimer">
                          Choose cash or an online method and pay your courier when they arrive.
                        </p>
                        )}
                      </div>
                      <label className="quantity-label" htmlFor={`quantity-${encodeURIComponent(food.key)}`}>
                        How much would you like?
                      </label>
                      <div className="reserve-controls">
                        <span className="input-with-suffix">
                          <input
                            id={`quantity-${encodeURIComponent(food.key)}`}
                            type="number"
                            min="0.1"
                            step="0.1"
                            max={food.quantity}
                            placeholder="0.0"
                            value={required[food.key] || ""}
                            onChange={event => setRequired(current => ({
                              ...current,
                              [food.key]: event.target.value
                            }))}
                          />
                          <span>kg</span>
                        </span>
                        <button
                          className="dashboard-button dashboard-button-primary"
                          type="button"
                          onClick={() => reserveFood(food)}
                        >
                          Reserve &amp; continue
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="dashboard-empty marketplace-empty">
                <span className="dashboard-empty-icon"><Utensils size={24} /></span>
                <h3>No matching food just yet</h3>
                <p>Try a different search or location, or check back soon for new listings.</p>
              </div>
            )}
          </>
        ) : (
          reservationOrders.length > 0 ? (
            <div className="reservation-orders">
              {reservationOrders.slice().reverse().map(order => {
                const paymentMethod = tipMethodsByOrder[order.id] ||
                  (tipPaymentMethods.some(method => method.id === order.tipMethod)
                    ? order.tipMethod
                    : "cash");
                const paymentLabel = tipPaymentMethods.find(
                  method => method.id === paymentMethod
                )?.label || paymentMethod;

                return (
                <article className="reservation-order" key={order.id}>
                  <div className="reservation-order-heading">
                    <div>
                      <span className="panel-kicker">YOUR PICKUP</span>
                      <h3>{order.name}</h3>
                      <p>{order.quantity} kg <span>·</span> {order.location}</p>
                      <p className="order-courier">
                        {order.assignedAgentName || order.assignedAgentEmail ? (
                          <>
                            <Truck size={14} /> {order.assignedAgentName || "Courier assigned"}
                            {order.agentEta && <span>· ETA {order.agentEta}</span>}
                          </>
                        ) : (
                          <>
                            <Clock3 size={14} /> Waiting for donor to assign a courier
                          </>
                        )}
                      </p>
                      {order.tipAmount > 0 && (
                        <p className="order-tip">
                          <Heart size={14} /> ₹{order.tipAmount} tip · {tipPaymentMethods.find(
                            method => method.id === order.tipMethod
                          )?.label || "Pay when courier arrives"}
                          {order.status === "arrived" &&
                            !["cash_reported", "cash_confirmed", "cash_collected", "upi_demo"].includes(order.tipStatus) &&
                            <span>· due now</span>}
                          {order.tipStatus === "cash_reported" && <span>· cash handed over, awaiting confirmation</span>}
                          {["cash_confirmed", "cash_collected"].includes(order.tipStatus) && <span>· cash received</span>}
                          {order.tipStatus === "upi_demo" && <span>· demo only, no payment sent</span>}
                        </p>
                      )}
                    </div>
                    <span className="food-category-label">{order.category}</span>
                  </div>

                  {Number(order.tipAmount) > 0 &&
                    !["cash_reported", "cash_confirmed", "cash_collected", "upi_demo"].includes(order.tipStatus) && (
                      <section
                        className={`arrival-tip-payment${order.status === "arrived" ? " is-active" : ""}`}
                        aria-label="Pay courier tip"
                      >
                        <div>
                          <h4>{order.status === "arrived"
                            ? "The courier has arrived"
                            : "Pay your courier tip at delivery"}</h4>
                          <p>{order.status === "arrived"
                            ? `Pay your ₹${order.tipAmount} tip now. Your OTP will be available automatically within 5 seconds after payment is confirmed.`
                            : `₹${order.tipAmount} tip · Payment options unlock when the courier arrives.`}</p>
                        </div>
                        <div className="tip-payment-options" aria-label="Choose arrival payment method">
                          {tipPaymentMethods.map(method => (
                            <button
                              className={paymentMethod === method.id ? "is-selected" : ""}
                              key={method.id}
                              type="button"
                              disabled={order.status !== "arrived"}
                              aria-pressed={paymentMethod === method.id}
                              onClick={() => setTipMethodsByOrder(current => ({
                                ...current,
                                [order.id]: method.id
                              }))}
                            >
                              {method.id === "cash" ? <Banknote size={14} /> : <CreditCard size={14} />}
                              {method.label}
                            </button>
                          ))}
                        </div>
                        {order.status === "arrived" ? (
                          <>
                            <button
                              className="dashboard-button dashboard-button-primary"
                              type="button"
                              onClick={() => recordTipPayment(order.id)}
                            >
                              {paymentMethod === "cash"
                                ? `I gave ₹${order.tipAmount} cash`
                                : `Record ${paymentLabel} payment`}
                            </button>
                            {paymentMethod !== "cash" && (
                              <small>Demo only: this does not open a payment app or transfer money.</small>
                            )}
                          </>
                        ) : (
                          <>
                            <button
                              className="dashboard-button dashboard-button-primary"
                              type="button"
                              disabled={!order.assignedAgentEmail && !order.assignedAgentName}
                              onClick={() => markCourierArrived(order.id)}
                            >
                              The courier is here — continue to payment
                            </button>
                            <small>
                              The courier or recipient can confirm arrival to open payment options.
                            </small>
                          </>
                        )}
                      </section>
                    )}
                  {order.status === "arrived" && order.tipStatus === "cash_reported" && (
                    <p className="arrival-tip-status">
                      You marked the cash tip as handed over. Waiting for the courier to confirm receipt.
                    </p>
                  )}
                  {order.status === "arrived" && order.tipStatus === "cash_confirmed" && !order.otpReleasedAt && (
                    <p className="arrival-tip-status">
                      Cash receipt confirmed. Your OTP will appear automatically within 5 seconds after confirmation.
                    </p>
                  )}
                  {order.status === "arrived" && order.tipStatus === "upi_demo" && !order.otpReleasedAt && (
                    <p className="arrival-tip-status">
                      Demo online payment recorded. No money was transferred. Your OTP will appear automatically within 5 seconds.
                    </p>
                  )}

                  <div className="shipment-list">
                    {order.shipments.map(shipment => (
                      <div className="shipment-step" key={shipment.id}>
                        <div className="shipment-step-heading">
                          <span className={`delivery-status status-${shipment.status}`}>
                            {getShipmentStatus(shipment.status, order.tipStatus, shipment.otp)}
                          </span>
                          <strong>{shipment.quantity} kg from {shipment.donorName}</strong>
                        </div>
                        {shipment.status === "awaiting_agent" && (
                          <p className="shipment-help">
                            Waiting for the donor to assign a delivery agent. Your OTP will appear here after assignment.
                          </p>
                        )}
                        {shipment.status === "agent_selected" && (
                          <p className="shipment-help">
                            <Truck size={15} /> {shipment.assignedAgentName} is selected. {order.tipAmount > 0
                              ? "The OTP is released within 5 seconds after courier payment is confirmed."
                              : "The donor will confirm the pickup and generate your OTP."}
                          </p>
                        )}
                        {shipment.otp && (
                          <div className="recipient-otp">
                            <div>
                              <span><Truck size={15} /> Delivery agent: {shipment.assignedAgentName}</span>
                              <p>Share this one-time code with your agent when they arrive.</p>
                            </div>
                            <strong aria-label="Delivery OTP">{shipment.otp}</strong>
                          </div>
                        )}
                        {shipment.status === "assigned" && !shipment.otp && (
                          <p className="shipment-help">
                            {order.tipStatus === "cash_reported"
                              ? "Waiting for the courier to confirm receipt of your cash tip."
                              : ["cash_confirmed", "upi_demo"].includes(order.tipStatus)
                                ? "Payment confirmed. Your OTP will appear automatically within 5 seconds."
                                : "Waiting for courier payment confirmation before the OTP timer starts."}
                          </p>
                        )}
                        {shipment.status === "delivered" && (
                          <p className="shipment-delivered">
                            <CheckCircle2 size={16} /> Delivered safely
                            {shipment.deliveredAt && (
                              <span> · {new Date(shipment.deliveredAt).toLocaleString()}</span>
                            )}
                          </p>
                        )}
                        <small className="shipment-expiry">Best before {formatExpiry(shipment)}</small>
                      </div>
                    ))}
                  </div>
                </article>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty marketplace-empty">
              <span className="dashboard-empty-icon"><Heart size={24} /></span>
              <h3>Your reservations will show up here</h3>
              <p>Reserve a listing to follow its delivery and one-time code here.</p>
            </div>
          )
        )}
      </section>
    </main>
  );
}
