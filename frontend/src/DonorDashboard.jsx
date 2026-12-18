
const foodImages = {
  "biryani": "https://loremflickr.com/600/400/biryani",
  "pulihora": "https://loremflickr.com/600/400/pulihora",
  "pizza": "https://loremflickr.com/600/400/pizza",
  "dosa": "https://loremflickr.com/600/400/dosa",
  "idly": "https://loremflickr.com/600/400/idli",
  "puri": "https://loremflickr.com/600/400/puri",
  "chapati": "https://loremflickr.com/600/400/chapati",
  "samosa": "https://loremflickr.com/600/400/samosa",
  "cake": "https://loremflickr.com/600/400/cake",
  "apple": "https://loremflickr.com/600/400/apple",
  "banana": "https://loremflickr.com/600/400/banana",
  "orange": "https://loremflickr.com/600/400/orange",
  "vegetables": "https://loremflickr.com/600/400/vegetables"
};

function getFoodImage(foodName) {
  const name = foodName.toLowerCase().trim();

  const matchedItem = Object.keys(foodImages).find(item =>
    name.includes(item)
  );

  return matchedItem
    ? foodImages[matchedItem]
    : "https://loremflickr.com/600/400/indianfood";
}
