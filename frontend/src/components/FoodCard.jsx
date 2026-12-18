
import { Utensils, MapPin, Clock } from "lucide-react";

const foodImages = {
  biryani: "https://loremflickr.com/600/400/biryani",
  pulihora: "https://loremflickr.com/600/400/rice",
  pizza: "https://loremflickr.com/600/400/pizza",
  dosa: "https://loremflickr.com/600/400/dosa",
  idli: "https://loremflickr.com/600/400/idli",
  samosa: "https://loremflickr.com/600/400/samosa",
  cake: "https://loremflickr.com/600/400/cake",
  fruits: "https://loremflickr.com/600/400/fruits",
  vegetables: "https://loremflickr.com/600/400/vegetables"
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

function FoodCard({ food, onReserve }) {
  return (
    <div className="food-card">

      <div className="food-card-image">
        <img
          src={getFoodImage(food.name)}
          alt={food.name}
          onError={(e) => {
            e.currentTarget.src =
              "https://loremflickr.com/600/400/indianfood";
          }}
        />
      </div>

      <div className="food-card-content">

        <span className="status">Available</span>

        <h3>{food.name}</h3>

        <p>
          <Utensils size={15} />
          {food.quantity}
        </p>

        <p>
          <MapPin size={15} />
          {food.location}
        </p>

        <p>
          <Clock size={15} />
          {food.expiry
            ? new Date(food.expiry).toLocaleString()
            : "Not specified"}
        </p>

        <small>Donor: {food.donorName}</small>

        <button
          className="submit-btn"
          onClick={() => onReserve(food.id)}
        >
          Reserve Food
        </button>

      </div>
    </div>
  );
}

export default FoodCard;
