import { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Leaf,
  MapPin,
  MessageSquareText,
  PackagePlus,
  Plus,
<<<<<<< Updated upstream
=======
  Star,
  Truck,
>>>>>>> Stashed changes
  Utensils
} from "lucide-react";
import { Link } from "react-router-dom";
import FoodImage from "../components/FoodImage.jsx";
import { api, getApiErrorMessage, toUiFood } from "../utils/api.js";
import { getExpiryDate } from "../utils/foodWorkflow.js";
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

<<<<<<< Updated upstream
function formatStatus(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
=======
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

function readFoodFeedback() {
  return JSON.parse(localStorage.getItem("foodFeedback") || "[]");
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
>>>>>>> Stashed changes
}

export default function DonorDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const userId = user?.id;
  const userName = user?.name;
  const userEmail = user?.email;
  const [food, setFood] = useState(emptyFood);
<<<<<<< Updated upstream
  const [donations, setDonations] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [isLoading, setIsLoading] = useState(Boolean(userId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
=======
  const [donations, setDonations] = useState(readDonations);
  const [deliveryRequests, setDeliveryRequests] = useState(readDeliveryRequests);
  const [foodFeedback, setFoodFeedback] = useState(readFoodFeedback);
  const [agents, setAgents] = useState(readDeliveryAgents);
  const [selectedAgents, setSelectedAgents] = useState({});
>>>>>>> Stashed changes
  const [formFeedback, setFormFeedback] = useState("");

  useEffect(() => {
<<<<<<< Updated upstream
    let active = true;
    if (!userId) return () => { active = false; };
=======
    function syncStoredData(event) {
      if (event.key === "foodDonations") setDonations(readDonations());
      if (event.key === "foodReservations") setDeliveryRequests(readDeliveryRequests());
      if (event.key === "foodOrders") setDeliveryRequests(readDeliveryRequests());
      if (event.key === "foodFeedback") setFoodFeedback(readFoodFeedback());
      if (event.key === "foodUsers") setAgents(readDeliveryAgents());
    }
>>>>>>> Stashed changes

    const currentUser = { id: userId, name: userName, email: userEmail };
    Promise.all([
      api.get(`/api/foods/donor/${userId}`),
      api.get(`/api/deliveries/donor/${userId}`)
    ])
      .then(([foodResponse, deliveryResponse]) => {
        if (!active) return;
        setDonations(foodResponse.data.map(item => toUiFood(item, currentUser)));
        setDeliveries(deliveryResponse.data);
      })
      .catch(requestError => {
        if (active) {
          setError(getApiErrorMessage(requestError, "Unable to load your food listings."));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [userEmail, userId, userName]);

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

<<<<<<< Updated upstream
  const availableDonations = donations.filter(item => item.status === "available");
  const reservedDonations = donations.filter(item => item.status === "reserved");
  const completedDonations = donations.filter(item => item.status === "completed");
=======
  const myDonations = donations.filter(item => item.donorEmail === user.email);
  const myDeliveryRequests = deliveryRequests.filter(
    item => item.donorEmail === user.email
  );
  const myFoodFeedback = foodFeedback
    .filter(item => item.donorEmail?.trim().toLowerCase() === user.email?.trim().toLowerCase())
    .slice()
    .sort((left, right) => Date.parse(right.submittedAt) - Date.parse(left.submittedAt));
  const availableDonations = myDonations.filter(item => Number(item.quantity) > 0);
>>>>>>> Stashed changes
  const totalQuantity = availableDonations.reduce(
    (total, item) => total + item.quantity,
    0
  );
  const urgentDonations = availableDonations.filter(item => {
    const hoursRemaining = (getExpiryDate(item) - new Date()) / (60 * 60 * 1000);
    return hoursRemaining > 0 && hoursRemaining <= 24;
  });

  function updateFood(field, value) {
    setFood(current => ({ ...current, [field]: value }));
  }

  async function addFood(event) {
    event.preventDefault();
    setError("");
    setFormFeedback("");
    setIsSubmitting(true);

    try {
      const { data } = await api.post("/api/foods", {
        foodName: food.name.trim(),
        category: food.category,
        quantity: String(Number(food.quantity)),
        location: food.location.trim(),
        manufactureDate: food.manufactureDate,
        manufactureTime: food.manufactureTime,
        expiryDate: food.expiryDate,
        expiryTime: food.expiryTime,
        donorId: user.id
      });
      setDonations(current => [...current, toUiFood(data, user)]);
      setFood(emptyFood);
      setFormFeedback(`${data.foodName} is now listed for your community.`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to publish this food listing."));
    } finally {
      setIsSubmitting(false);
    }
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

          {error && <p className="dashboard-feedback error" role="alert">{error}</p>}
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
                required
                value={food.name}
                onChange={event => updateFood("name", event.target.value)}
                placeholder="e.g. Vegetable biryani"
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

            <button
              className="dashboard-button dashboard-button-primary field-full"
              type="submit"
              disabled={isSubmitting}
            >
              <PackagePlus size={18} />
              {isSubmitting ? "Publishing..." : "Publish food listing"}
            </button>
          </form>
        </section>

        <section className="dashboard-panel donations-panel">
          <div className="panel-heading panel-heading-spread">
            <div>
              <span className="panel-kicker">YOUR COMMUNITY IMPACT</span>
              <h2>Your food inventory</h2>
              <p>Listings and reservation status from FoodBridge.</p>
            </div>
            <span className="listing-count">{availableDonations.length}</span>
          </div>
          {isLoading ? <p>Loading your listings...</p> : availableDonations.length ? (
            <div className="donation-list">
              {availableDonations.map(item => (
                <article className="donation-item" key={item.id}>
                  <FoodImage className="donation-image" foodName={item.name} category={item.category} />
                  <div className="donation-item-copy">
                    <div className="donation-item-title">
                      <h3>{item.name}</h3>
                      <span className="availability-pill">Available</span>
                    </div>
                    <p>{item.category} · {item.quantity} kg remaining</p>
                    <p><MapPin size={14} /> {item.location}</p>
                    <small>Best before {item.expiryDate} {item.expiryTime}</small>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty inline-empty">
              <span className="dashboard-empty-icon"><Utensils size={24} /></span>
              <h3>Your first listing starts here</h3>
              <p>Published listings will appear here.</p>
            </div>
          )}
        </section>
      </div>

      <section className="dashboard-panel delivery-requests-panel">
        <div className="panel-heading panel-heading-spread">
          <div>
            <span className="panel-kicker">RESERVATIONS</span>
            <h2>Reservation status</h2>
            <p>Track delivery assignment and handoff status.</p>
          </div>
        </div>
        {reservedDonations.length || completedDonations.length ? (
          <div className="delivery-request-list">
            {[...reservedDonations, ...completedDonations].map(item => (
              <article className="delivery-request-card" key={item.id}>
                <div className="delivery-request-main">
                  <div className="delivery-request-title">
                    <div>
                      <span className={`delivery-status status-${item.status}`}>
                        {formatStatus(item.status)}
                      </span>
                      <h3>{item.quantity} kg {item.name}</h3>
                    </div>
                    <span className="delivery-order-location">
                      <MapPin size={14} /> {item.location}
                    </span>
                  </div>
                  {item.recipientId && <p>Reserved by recipient #{item.recipientId}</p>}
                  {deliveries.find(delivery => delivery.foodId === item.id) && (
                    <p>
                      Courier #{deliveries.find(delivery => delivery.foodId === item.id).agentId}
                      {" · "}
                      {formatStatus(deliveries.find(
                        delivery => delivery.foodId === item.id
                      ).status)}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty delivery-empty">
            <span className="dashboard-empty-icon"><Clock3 size={24} /></span>
            <h3>No reservations yet</h3>
            <p>Recipient reservations will appear here.</p>
          </div>
        )}
      </section>

      <section className="dashboard-panel donor-feedback-panel">
        <div className="panel-heading">
          <span className="panel-heading-icon"><MessageSquareText size={19} /></span>
          <div>
            <span className="panel-kicker">HEAR FROM YOUR COMMUNITY</span>
            <h2>Food item feedback</h2>
            <p>Feedback recipients left about your donated food.</p>
          </div>
        </div>

        {myFoodFeedback.length > 0 ? (
          <div className="donor-food-feedback-list">
            {myFoodFeedback.map(item => {
              const submittedDate = new Date(item.submittedAt);
              const formattedDate = Number.isNaN(submittedDate.getTime())
                ? "Date unavailable"
                : submittedDate.toLocaleDateString();

              return (
                <article className="donor-food-feedback-card" key={item.id}>
                  <div className="donor-food-feedback-heading">
                    <div>
                      <h3>{item.itemName}</h3>
                      <span>{item.quantity} kg order</span>
                    </div>
                    <div
                      className="donor-food-feedback-rating"
                      aria-label={`${item.rating} out of 5 stars`}
                    >
                      <Star size={16} fill="currentColor" />
                      <strong>{item.rating}/5</strong>
                    </div>
                  </div>
                  <p className="donor-food-feedback-message">{item.message}</p>
                  <div className="donor-food-feedback-meta">
                    <span>From {item.recipientName || "Recipient"}</span>
                    <time dateTime={item.submittedAt}>{formattedDate}</time>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="dashboard-empty donor-feedback-empty">
            <span className="dashboard-empty-icon"><MessageSquareText size={23} /></span>
            <h3>No feedback yet</h3>
            <p>Recipient feedback for your food listings will appear here.</p>
          </div>
        )}
      </section>
    </main>
  );
}
