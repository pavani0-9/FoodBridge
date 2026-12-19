import { useEffect, useMemo, useState } from "react";
import {
  Apple,
  CheckCircle2,
  Clock3,
  Heart,
  MapPin,
  Search,
  ShoppingBasket,
  Soup,
  Truck,
  Utensils
} from "lucide-react";
import { Link } from "react-router-dom";
import FoodImage from "../components/FoodImage.jsx";
import { api, getApiErrorMessage, toUiFood } from "../utils/api.js";
import "./DashboardPages.css";

const categories = ["All", "Hot", "Cool", "Sweet", "Fruits", "Vegetables", "Other"];

function formatExpiry(food) {
  if (!food.expiryDate) return "Expiry not specified";
  const date = new Date(`${food.expiryDate}T${food.expiryTime || "23:59"}`);
  return Number.isNaN(date.getTime())
    ? "Expiry not specified"
    : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export default function RecipientDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const userId = user?.id;
  const userName = user?.name;
  const userEmail = user?.email;
  const [foods, setFoods] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [agents, setAgents] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [isLoading, setIsLoading] = useState(Boolean(userId));
  const [activeAction, setActiveAction] = useState(null);
  const [selectedAgents, setSelectedAgents] = useState({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("All");
  const [activeTab, setActiveTab] = useState("available");

  useEffect(() => {
    let active = true;
    if (!userId) return () => { active = false; };

    const currentUser = { id: userId, name: userName, email: userEmail };
    Promise.all([
      api.get("/api/foods/available"),
    api.get(`/api/foods/recipient/${userId}`),
    api.get("/api/users/agents"),
    api.get(`/api/deliveries/recipient/${userId}`)
    ])
    .then(([availableResponse, reservationResponse, agentResponse, deliveryResponse]) => {
        if (!active) return;
      setFoods(availableResponse.data.map(item => toUiFood(item, currentUser)));
      setReservations(reservationResponse.data.map(item => toUiFood(item, currentUser)));
      setAgents(agentResponse.data);
      setDeliveries(deliveryResponse.data);
      })
      .catch(requestError => {
        if (active) {
          setError(getApiErrorMessage(requestError, "Unable to load food listings."));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [userEmail, userId, userName]);

  const locations = useMemo(() => [...new Set(
    foods.map(food => food.location.trim()).filter(Boolean)
  )], [foods]);
  const filteredFoods = useMemo(() => foods.filter(food => {
    const query = search.trim().toLowerCase();
    const matchesSearch = `${food.name} ${food.location} ${food.donorName}`
      .toLowerCase().includes(query);
    const matchesLocation = !location || food.location === location;
    const matchesCategory = category === "All" || food.category === category;
    return matchesSearch && matchesLocation && matchesCategory;
  }), [foods, search, location, category]);
  const reservedFoods = reservations.filter(food => food.status === "reserved");
  const completedFoods = reservations.filter(food => food.status === "completed");
  const reservedQuantity = reservedFoods.reduce((total, food) => total + food.quantity, 0);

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

  async function reserveFood(food) {
    const agentId = selectedAgents[food.id] || agents[0]?.id;
    if (!agentId) {
      setFeedback({ type: "error", message: "No delivery agents are registered yet." });
      return;
    }

    setError("");
    setFeedback(null);
    setActiveAction(food.id);
    try {
      const { data } = await api.put(`/api/foods/${food.id}/reserve`, null, {
        params: { recipientId: user.id, agentId }
      });
      setFoods(current => current.filter(item => item.id !== data.id));
      setReservations(current => [toUiFood(data, user), ...current]);
      const { data: updatedDeliveries } = await api.get(
        `/api/deliveries/recipient/${user.id}`
      );
      setDeliveries(updatedDeliveries);
      setFeedback({ type: "success", message: `${data.foodName} reserved successfully.` });
      setActiveTab("reserved");
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to reserve this listing."));
      if (requestError.response?.status === 409) {
        api.get("/api/foods/available")
          .then(({ data }) => setFoods(data.map(item => toUiFood(item, user))))
          .catch(refreshError => {
            setError(getApiErrorMessage(refreshError, "Unable to refresh available listings."));
          });
      }
    } finally {
      setActiveAction(null);
    }
  }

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
          <div><strong>{foods.length}</strong><span>Available listings</span></div>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon peach"><Clock3 size={19} /></span>
          <div><strong>{reservedFoods.length}</strong><span>Your reservations</span></div>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon lavender"><Heart size={19} /></span>
          <div><strong>{reservedQuantity.toLocaleString()} kg</strong><span>Reserved food</span></div>
        </article>
      </section>

      <section className="dashboard-panel marketplace-panel">
        <div className="marketplace-heading">
          <div>
            <span className="panel-kicker">A LITTLE KINDNESS, CLOSE BY</span>
            <h2>Find something fresh</h2>
            <p>Listings and reservations are synced with FoodBridge.</p>
          </div>
          <div className="marketplace-mark"><Soup size={24} /></div>
        </div>

        {error && <p className="dashboard-feedback error" role="alert">{error}</p>}
        {feedback && (
          <p className={`dashboard-feedback ${feedback.type}`} role="status">
            <CheckCircle2 size={17} /> {feedback.message}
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
            Available food <span>{foods.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "reserved"}
            className={activeTab === "reserved" ? "is-active" : ""}
            onClick={() => setActiveTab("reserved")}
          >
            My reservations <span>{reservedFoods.length + completedFoods.length}</span>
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

            {isLoading ? <p>Loading available food...</p> : filteredFoods.length ? (
              <div className="marketplace-grid">
                {filteredFoods.map(food => (
                  <article className="market-food-card" key={food.id}>
                    <div className="market-food-photo">
                      <FoodImage
                        className="market-food-image"
                        foodName={food.name}
                        category={food.category}
                      />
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
                      <p className="food-contribution">Shared by {food.donorName}</p>
                      <p className="food-expiry"><Clock3 size={14} /> Best before: {formatExpiry(food)}</p>
                      <label className="checkout-label" htmlFor={`agent-${food.id}`}>
                        <Truck size={15} /> Delivery agent
                      </label>
                      <select
                        id={`agent-${food.id}`}
                        className="checkout-select"
                        value={selectedAgents[food.id] || agents[0]?.id || ""}
                        onChange={event => setSelectedAgents(current => ({
                          ...current,
                          [food.id]: Number(event.target.value)
                        }))}
                        disabled={!agents.length}
                      >
                        {agents.length ? agents.map(agent => (
                          <option key={agent.id} value={agent.id}>{agent.name}</option>
                        )) : <option value="">No delivery agents available</option>}
                      </select>
                      <p className="quantity-label">Reserve the full listing</p>
                      <button
                        className="dashboard-button dashboard-button-primary"
                        type="button"
                        disabled={activeAction === food.id || !agents.length}
                        onClick={() => reserveFood(food)}
                      >
                        {activeAction === food.id ? "Reserving..." : "Reserve food"}
                      </button>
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
          <div className="reservation-orders">
            {[...reservedFoods, ...completedFoods].length ? (
              [...reservedFoods, ...completedFoods].map(food => (
                <article className="reservation-order" key={food.id}>
                  <div className="reservation-order-heading">
                    <div>
                      <span className="panel-kicker">
                        {food.status === "reserved" ? "RESERVED" : "COMPLETED"}
                      </span>
                      <h3>{food.name}</h3>
                      <p>{food.quantity} kg · {food.location}</p>
                      <p>Best before: {formatExpiry(food)}</p>
                    </div>
                    <span className="food-category-label">{food.category}</span>
                  </div>
                  {deliveries.find(delivery => delivery.foodId === food.id) && (
                    <div className="shipment-step">
                      <p>
                        Courier: {agents.find(agent =>
                          agent.id === deliveries.find(item => item.foodId === food.id).agentId
                        )?.name || "Assigned"}
                        {" · "}
                        {deliveries.find(item => item.foodId === food.id).status}
                      </p>
                      {deliveries.find(item => item.foodId === food.id).otp && (
                        <p>
                          Share this delivery code with your courier:{" "}
                          <strong>{deliveries.find(item => item.foodId === food.id).otp}</strong>
                        </p>
                      )}
                    </div>
                  )}
                </article>
              ))
            ) : (
              <div className="dashboard-empty marketplace-empty">
                <span className="dashboard-empty-icon"><Heart size={24} /></span>
                <h3>No reservations yet</h3>
                <p>Reserve an available listing to see it here.</p>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
