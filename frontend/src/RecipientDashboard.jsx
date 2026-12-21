
import React, { useEffect, useState } from "react";
import "./Dashboard.css";


const foodImages = {
  biryani: "https://loremflickr.com/600/400/biryani",
  pulihora: "https://loremflickr.com/600/400/pulihora",
  pizza: "https://loremflickr.com/600/400/pizza",
  dosa: "https://loremflickr.com/600/400/dosa",
  idli: "https://loremflickr.com/600/400/idli",
  samosa: "https://loremflickr.com/600/400/samosa",
  cake: "https://loremflickr.com/600/400/cake"
};

function getFoodImage(foodName) {
  const name = (foodName || "").toLowerCase();

  const matchedKey = Object.keys(foodImages).find(key =>
    name.includes(key)
  );

  return matchedKey
    ? foodImages[matchedKey]
    : "https://loremflickr.com/600/400/indianfood";
}


export default function RecipientDashboard() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "{}");

  const [foods, setFoods] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [location, setLocation] = useState("All");
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    loadData();
  }, []);

  function loadData() {
    setFoods(JSON.parse(localStorage.getItem("foodDonations") || "[]"));
    setReservations(JSON.parse(localStorage.getItem("foodReservations") || "[]"));
  }

  function saveFoods(updated) {
    localStorage.setItem("foodDonations", JSON.stringify(updated));
    setFoods(updated);
  }

  function saveReservations(updated) {
    localStorage.setItem("foodReservations", JSON.stringify(updated));
    setReservations(updated);
  }

  function changeQuantity(id, amount, max) {
    setQuantities(previous => ({
      ...previous,
      [id]: Math.max(1, Math.min(max, (previous[id] || 1) + amount))
    }));
  }

  function reserveFood(food) {
    const amount = quantities[food.id] || 1;

    if (amount > Number(food.quantity)) {
      alert("Requested quantity is not available");
      return;
    }

    const allFoods = JSON.parse(localStorage.getItem("foodDonations") || "[]");
    const updatedFoods = allFoods.map(item =>
      item.id === food.id
        ? { ...item, quantity: Number(item.quantity) - amount }
        : item
    );

    const allReservations = JSON.parse(
      localStorage.getItem("foodReservations") || "[]"
    );

    const reservation = {
      id: Date.now(),
      foodId: food.id,
      foodName: food.name,
      category: food.category,
      location: food.location,
      quantity: amount,
      recipientEmail: user.email || "recipient@foodbridge.com",
      recipientName: user.name || "Recipient",
      reservedAt: new Date().toISOString()
    };

    localStorage.setItem("foodDonations", JSON.stringify(updatedFoods));
    localStorage.setItem(
      "foodReservations",
      JSON.stringify([...allReservations, reservation])
    );

    setFoods(updatedFoods);
    setReservations([...allReservations, reservation]);
    setQuantities(previous => ({ ...previous, [food.id]: 1 }));

    alert("Food reserved successfully! 💚");
  }

  function cancelReservation(reservation) {
    if (!window.confirm("Cancel this reservation?")) return;

    const allFoods = JSON.parse(localStorage.getItem("foodDonations") || "[]");
    const updatedFoods = allFoods.map(food =>
      food.id === reservation.foodId
        ? { ...food, quantity: Number(food.quantity) + Number(reservation.quantity) }
        : food
    );

    const allReservations = JSON.parse(
      localStorage.getItem("foodReservations") || "[]"
    );
    const updatedReservations = allReservations.filter(
      item => item.id !== reservation.id
    );

    localStorage.setItem("foodDonations", JSON.stringify(updatedFoods));
    localStorage.setItem("foodReservations", JSON.stringify(updatedReservations));

    setFoods(updatedFoods);
    setReservations(updatedReservations);
  }

  const locations = [...new Set(foods.map(food => food.location).filter(Boolean))];

  const filteredFoods = foods.filter(food => {
    const matchesSearch = food.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || food.category === category;
    const matchesLocation = location === "All" || food.location === location;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesLocation &&
      Number(food.quantity) > 0
    );
  });

  const myReservations = reservations.filter(
    item => item.recipientEmail === (user.email || "recipient@foodbridge.com")
  );

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>FoodBridge</h1>
          <p>Recipient Dashboard</p>
        </div>
        <span className="welcome-user">Welcome, {user.name || "Recipient"} 👋</span>
      </header>

      <section className="dashboard-hero">
        <div>
          <h2>Good Food Should Never Go to Waste 💚</h2>
          <p>Find available food and reserve only what you need.</p>
        </div>
        <span className="hero-emoji">🍱</span>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span>🍲</span>
          <h2>{foods.filter(f => Number(f.quantity) > 0).length}</h2>
          <p>Available Food Items</p>
        </div>
        <div className="stat-card">
          <span>📦</span>
          <h2>{myReservations.length}</h2>
          <p>My Reservations</p>
        </div>
      </section>

      <section className="dashboard-panel">
        <h2>Find Available Food 🔍</h2>

        <div className="filter-row">
          <input
            className="search-box"
            placeholder="Search food name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option>All</option>
            <option>Hot</option>
            <option>Sweet</option>
            <option>Fruits</option>
            <option>Vegetables</option>
          </select>

          <select value={location} onChange={e => setLocation(e.target.value)}>
            <option value="All">All Locations</option>
            {locations.map(place => (
              <option key={place} value={place}>{place}</option>
            ))}
          </select>
        </div>

        <div className="food-grid">
          {filteredFoods.map(food => (
            <article className="food-card" key={food.id}>
              
<img
  src={getFoodImage(food.name)}
  alt={food.name}
  onError={(e) => {
    e.currentTarget.src =
      "https://loremflickr.com/600/400/indianfood";
  }}
/>
              <div className="food-card-content">
                <span className="category-tag">{food.category}</span>
                <h3>{food.name}</h3>
                <p>📍 {food.location}</p>
                <p>⚖️ Available: {food.quantity}</p>
                <p>⏰ Expiry: {food.expiryDate} {food.expiryTime}</p>

                <div className="quantity-control">
                  <button
                    onClick={() => changeQuantity(food.id, -1, Number(food.quantity))}
                  >
                    −
                  </button>
                  <strong>{quantities[food.id] || 1}</strong>
                  <button
                    onClick={() => changeQuantity(food.id, 1, Number(food.quantity))}
                  >
                    +
                  </button>
                </div>

                <button
                  className="primary-btn reserve-btn"
                  onClick={() => reserveFood(food)}
                >
                  Reserve Food 💚
                </button>
              </div>
            </article>
          ))}

          {filteredFoods.length === 0 && (
            <p className="empty-message">No matching food items available.</p>
          )}
        </div>
      </section>

      <section className="dashboard-panel">
        <h2>My Selected Food 📦</h2>

        <div className="reservation-list">
          {myReservations.map(item => (
            <div className="reservation-card" key={item.id}>
              <div>
                <h3>{item.foodName}</h3>
                <p>Category: {item.category}</p>
                <p>📍 {item.location}</p>
                <p>Reserved Quantity: {item.quantity}</p>
              </div>

              <button
                className="delete-btn"
                onClick={() => cancelReservation(item)}
              >
                Cancel Reservation
              </button>
            </div>
          ))}

          {myReservations.length === 0 && (
            <p className="empty-message">You haven't reserved any food yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
