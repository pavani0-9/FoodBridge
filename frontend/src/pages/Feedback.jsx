import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Heart, PackageCheck, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { createId, enrichReservations } from "../utils/foodWorkflow.js";
import "./feedvack.css";

function readRecipientFoodItems(user) {
  if (!user?.email) return [];

  const donations = JSON.parse(localStorage.getItem("foodDonations") || "[]");
  const reservations = JSON.parse(localStorage.getItem("foodReservations") || "[]");
  const orders = JSON.parse(localStorage.getItem("foodOrders") || "[]");
  const recipientEmail = user.email.trim().toLowerCase();

  return enrichReservations(reservations, donations, orders).filter(item =>
    item.recipientEmail?.trim().toLowerCase() === recipientEmail &&
    item.donorEmail
  );
}

function readFeedback() {
  return JSON.parse(localStorage.getItem("foodFeedback") || "[]");
}

export default function Feedback() {
  const user = JSON.parse(localStorage.getItem("foodUser") || "null");
  const [rating, setRating] = useState(0);
  const [selectedReservationId, setSelectedReservationId] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [foodItems, setFoodItems] = useState(() => readRecipientFoodItems(user));
  const [feedbackEntries, setFeedbackEntries] = useState(readFeedback);

  const userEmail = user?.email?.trim().toLowerCase() || "";
  const reviewedReservationIds = new Set(
    feedbackEntries
      .filter(entry => entry.recipientEmail?.trim().toLowerCase() === userEmail)
      .map(entry => entry.reservationId)
  );
  const reviewableItems = foodItems.filter(item =>
    !reviewedReservationIds.has(item.id)
  );
  const selectedItem = reviewableItems.find(item =>
    item.id === selectedReservationId
  ) || reviewableItems[0];

  useEffect(() => {
    function syncStoredData(event) {
      if (["foodDonations", "foodReservations", "foodOrders"].includes(event.key)) {
        setFoodItems(readRecipientFoodItems({ email: userEmail }));
      }
      if (event.key === "foodFeedback") {
        setFeedbackEntries(readFeedback());
      }
    }

    window.addEventListener("storage", syncStoredData);
    return () => window.removeEventListener("storage", syncStoredData);
  }, [userEmail]);

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!selectedItem) {
      setError("Choose one of your food orders before sending feedback.");
      return;
    }

    if (!rating) {
      setError("Please choose a star rating before submitting.");
      return;
    }

    let savedFeedback;
    try {
      savedFeedback = readFeedback();
    } catch {
      setError("Saved feedback data couldn't be read, so nothing was overwritten.");
      return;
    }

    if (!Array.isArray(savedFeedback)) {
      setError("Saved feedback data is invalid, so nothing was overwritten.");
      return;
    }

    if (savedFeedback.some(entry =>
      entry.reservationId === selectedItem.id &&
      entry.recipientEmail?.trim().toLowerCase() === userEmail
    )) {
      setFeedbackEntries(savedFeedback);
      setError("You've already left feedback for this food item.");
      return;
    }

    const newFeedback = {
      id: createId("feedback"),
      reservationId: selectedItem.id,
      orderId: selectedItem.orderId,
      foodId: selectedItem.foodId,
      itemName: selectedItem.name,
      donorEmail: selectedItem.donorEmail.trim().toLowerCase(),
      donorName: selectedItem.donorName,
      recipientEmail: userEmail,
      recipientName: user.name || "Recipient",
      quantity: selectedItem.quantity,
      rating,
      message: message.trim(),
      submittedAt: new Date().toISOString()
    };
    const updatedFeedback = [...savedFeedback, newFeedback];

    try {
      localStorage.setItem("foodFeedback", JSON.stringify(updatedFeedback));
      setFeedbackEntries(updatedFeedback);
      setSubmitted(true);
    } catch {
      setError("We couldn't save your feedback on this device. Please try again.");
    }
  }

  function startAnotherFeedback() {
    setRating(0);
    setSelectedReservationId("");
    setMessage("");
    setSubmitted(false);
    setError("");
  }

  if (!user || user.role !== "recipient") {
    return (
      <main className="feedback-page">
        <section className="feedback-card feedback-empty-state">
          <span className="feedback-success-icon"><PackageCheck size={30} /></span>
          <h2>Feedback is for your food orders</h2>
          <p>Sign in as a recipient to review a food item you reserved.</p>
          <Link className="feedback-submit" to="/login">
            Log in to continue <ArrowRight size={17} />
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="feedback-page">
      <section className="feedback-intro">
        <span className="feedback-eyebrow"><Heart size={15} /> YOUR VOICE MATTERS</span>
        <h1>Help us make <span>FoodBridge better.</span></h1>
        <p>
          Your experience helps us bring more food and more people together.
          Tell us what went well or what we can improve.
        </p>
      </section>

      <section className="feedback-card" aria-labelledby="feedback-form-title">
        {submitted ? (
          <div className="feedback-success" role="status">
            <span className="feedback-success-icon"><CheckCircle2 size={30} /></span>
            <h2>Thank you for sharing!</h2>
            <p>Your feedback has been saved and will appear in the donor&apos;s dashboard.</p>
            <button className="feedback-submit" type="button" onClick={startAnotherFeedback}>
              Leave more feedback <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <>
            <div className="feedback-card-heading">
              <span className="feedback-step">A MOMENT TO SHARE</span>
              <h2 id="feedback-form-title">How was your food?</h2>
              <p>Choose an item you reserved. Your feedback will go directly to its donor.</p>
            </div>

            {reviewableItems.length > 0 ? (
              <form className="feedback-form" onSubmit={handleSubmit}>
                <label className="feedback-field">
                  Food item <span aria-hidden="true">*</span>
                  <select
                    value={selectedItem?.id || ""}
                    onChange={event => setSelectedReservationId(event.target.value)}
                    required
                  >
                    {reviewableItems.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.quantity} kg · donated by {item.donorName}
                      </option>
                    ))}
                  </select>
                </label>

                <fieldset className="feedback-rating">
                  <legend>Your rating <span aria-hidden="true">*</span></legend>
                  <div className="feedback-stars" role="group" aria-label="Rate this food item">
                    {[1, 2, 3, 4, 5].map(value => (
                      <button
                        key={value}
                        className={`feedback-star${value <= rating ? " is-selected" : ""}`}
                        type="button"
                        aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                        aria-pressed={rating === value}
                        onClick={() => setRating(value)}
                      >
                        <Star size={30} fill={value <= rating ? "currentColor" : "none"} />
                      </button>
                    ))}
                    <span className="feedback-rating-label" aria-live="polite">
                      {rating ? ["", "Not great", "Could be better", "Good", "Very good", "Excellent"][rating] : "Select a rating"}
                    </span>
                  </div>
                </fieldset>

                <label className="feedback-field">
                  Tell the donor about this item <span aria-hidden="true">*</span>
                  <textarea
                    value={message}
                    onChange={event => setMessage(event.target.value)}
                    placeholder="Share what you liked or what could be better..."
                    rows={5}
                    maxLength={1000}
                    required
                  />
                  <span className="feedback-character-count">{message.length}/1000</span>
                </label>

                {error && <p className="feedback-error" role="alert">{error}</p>}

                <button className="feedback-submit" type="submit">
                  Send feedback to donor <ArrowRight size={17} />
                </button>
                <p className="feedback-privacy">
                  Your feedback will appear in the matching donor&apos;s dashboard on this browser.
                </p>
              </form>
            ) : (
              <div className="feedback-no-orders">
                <PackageCheck size={23} />
                <p>
                  {foodItems.length > 0
                    ? "You've already left feedback for all your food items."
                    : "Your reserved food items will appear here. Reserve food first to leave item-specific feedback."}
                </p>
                {!foodItems.length && (
                  <Link to="/recipient">Browse available food <ArrowRight size={15} /></Link>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}