import { useEffect, useState } from "react";

const foodImageMatches = [
  {
    keywords: ["biryani", "pulao", "pulav"],
    src: "https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["dosa"],
    src: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["idli"],
    src: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["samosa"],
    src: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["pizza"],
    src: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["cake", "cupcake", "pastry", "dessert", "sweet"],
    src: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["fruit", "apple", "orange", "banana", "grape", "mango"],
    src: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["vegetable", "salad"],
    src: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["burger"],
    src: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["bread", "roti", "chapati", "naan"],
    src: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["pasta", "noodle"],
    src: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=80"
  },
  {
    keywords: ["rice", "pulihora", "puliyogare", "pongal"],
    src: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80"
  }
];

const categoryEmojis = {
  Hot: "🍲",
  Cool: "🍦",
  Sweet: "🍰",
  Fruits: "🍎",
  Vegetables: "🥬"
};

function findFoodImage(foodName) {
  const name = (foodName || "").toLowerCase();
  if (name.includes("rice") && name.trim() !== "rice") return undefined;

  return foodImageMatches.find(({ keywords }) =>
    keywords.some(keyword => name.includes(keyword))
  )?.src;
}

function normalizeFoodName(name) {
  return name.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
}

async function findWikipediaFoodImage(foodName, signal) {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${foodName} food`,
    gsrnamespace: "0",
    gsrlimit: "10",
    prop: "pageimages|info",
    piprop: "thumbnail",
    pithumbsize: "900",
    inprop: "url",
    format: "json",
    origin: "*"
  });
  const response = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, { signal });

  if (!response.ok) {
    throw new Error(`Wikipedia image search failed with status ${response.status}`);
  }

  const data = await response.json();
  const normalizedFoodName = normalizeFoodName(foodName);
  const foodWords = normalizedFoodName.split(/\s+/).filter(Boolean);
  const pages = Object.values(data.query?.pages || [])
    .filter(page => page.thumbnail?.source && page.fullurl)
    .map(page => {
      const normalizedTitle = normalizeFoodName(page.title);
      const titleWords = normalizedTitle.split(/\s+/);
      const matchScore = foodWords.filter(word =>
        titleWords.some(titleWord => titleWord.includes(word) || word.includes(titleWord))
      ).length / foodWords.length;

      return { ...page, isExactTitle: normalizedTitle === normalizedFoodName, matchScore };
    })
    .filter(page => page.matchScore >= 0.5)
    .sort((first, second) =>
      Number(second.isExactTitle) - Number(first.isExactTitle)
      || second.matchScore - first.matchScore
      || first.index - second.index
    );
  const page = pages[0];

  return page
    ? { src: page.thumbnail.source, sourceUrl: page.fullurl }
    : null;
}

export default function FoodImage({ foodName, category, className = "" }) {
  const curatedImage = findFoodImage(foodName);
  const foodKey = (foodName || "").trim().toLowerCase();
  const [photoLookup, setPhotoLookup] = useState({ foodKey: "", photo: null, status: "idle" });
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const isCurd = /curd|yogurt|yoghurt|raita/i.test(foodName || "");

  useEffect(() => {
    if (curatedImage || !foodName?.trim()) return undefined;

    const controller = new AbortController();
    findWikipediaFoodImage(foodName.trim(), controller.signal)
      .then(photo => {
        if (!controller.signal.aborted) {
          setPhotoLookup({ foodKey, photo, status: photo ? "loaded" : "not-found" });
        }
      })
      .catch(error => {
        if (error.name !== "AbortError") {
          console.error(`Could not find a food photo for "${foodName}".`, error);
          setPhotoLookup({ foodKey, photo: null, status: "error" });
        }
      });

    return () => controller.abort();
  }, [curatedImage, foodKey, foodName]);

  const photo = curatedImage
    ? { src: curatedImage, sourceUrl: null }
    : photoLookup.foodKey === foodKey ? photoLookup.photo : null;
  const imageFailed = photo?.src === failedImageUrl;
  const photoLookupComplete = photoLookup.foodKey === foodKey
    && photoLookup.status !== "idle";

  return (
    <div
      className={`food-image-visual ${className}`}
      role="img"
      aria-label={`${foodName || category || "Fresh food"} ${photo && !imageFailed ? "photo" : "illustration"}`}
    >
      <svg className="food-illustration" viewBox="0 0 220 140" aria-hidden="true">
        <ellipse cx="110" cy="111" rx="76" ry="15" fill="#dce8d5" />
        <ellipse cx="110" cy="91" rx="77" ry="30" fill="#fffdf7" />
        <ellipse cx="110" cy="89" rx="60" ry="22" fill="#e7eddf" />
        {category === "Sweet" ? (
          <>
            <path d="M66 91 103 43l50 18-21 39z" fill="#edb86a" />
            <path d="m66 91 66 9v12l-66-8z" fill="#f3d9a7" />
            <path d="m75 81 37 8 8-12-36-9z" fill="#fff5df" />
            <path d="m89 62 37 8 7-11-34-12z" fill="#fff5df" />
            <circle cx="106" cy="45" r="8" fill="#d96052" />
            <path d="M106 36c3-7 10-7 14-4-4 5-8 7-14 4" fill="#4a8a54" />
          </>
        ) : category === "Cool" && isCurd ? (
          <>
            <path d="M66 76h88l-9 31c-2 8-9 13-17 13H92c-8 0-15-5-17-13z" fill="#b9d8da" />
            <ellipse cx="110" cy="76" rx="44" ry="12" fill="#fffdf7" />
            <ellipse cx="110" cy="76" rx="33" ry="7" fill="#f3f6ec" />
            <path d="M79 108c17 10 45 12 62 0" fill="none" stroke="#83b9bd" strokeWidth="4" strokeLinecap="round" />
            <circle cx="97" cy="74" r="3" fill="#d5e6d3" />
            <circle cx="119" cy="77" r="3" fill="#d5e6d3" />
          </>
        ) : category === "Cool" ? (
          <>
            <path d="m82 73 56 1-24 47z" fill="#d99c57" />
            <path d="m91 81 31-1m-25 13 19-1m-13 12 8-1" stroke="#b8773d" strokeWidth="3" strokeLinecap="round" />
            <circle cx="91" cy="70" r="19" fill="#f3d9a7" />
            <circle cx="112" cy="57" r="20" fill="#f7f3e8" />
            <circle cx="132" cy="70" r="18" fill="#d8e9e9" />
            <circle cx="113" cy="39" r="5" fill="#d96052" />
          </>
        ) : category === "Fruits" ? (
          <>
            <circle cx="86" cy="81" r="20" fill="#e65d45" />
            <circle cx="122" cy="82" r="21" fill="#f3a83c" />
            <circle cx="151" cy="88" r="15" fill="#e5c347" />
            <path d="M86 60c-2-9 2-13 6-16" fill="none" stroke="#705136" strokeWidth="4" strokeLinecap="round" />
            <path d="M92 48c7-8 14-6 17-2-5 5-11 7-17 2" fill="#5c9650" />
            <path d="M122 60c-1-8 2-12 5-15" fill="none" stroke="#705136" strokeWidth="4" strokeLinecap="round" />
            <path d="M128 48c7-7 13-5 16-1-5 5-10 7-16 1" fill="#5c9650" />
          </>
        ) : category === "Vegetables" ? (
          <>
            <path d="m78 63 39 12-24 42-16-54" fill="#e7903d" />
            <path d="M85 62c-4-16-16-18-22-16 1 11 8 18 22 16M87 61c3-17 16-21 22-18-4 12-11 18-22 18M84 62c0-14 7-24 14-27 4 11 0 22-14 27" fill="#578c4e" />
            <circle cx="137" cy="83" r="19" fill="#dc6350" />
            <path d="M136 65c2-9 9-12 15-10-2 7-7 11-15 10" fill="#5b9051" />
            <path d="m144 76 8 2m-25 16 8-2" stroke="#f08c76" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M64 77c0-20 21-33 46-33s46 13 46 33v24H64z" fill="#efb55f" />
            <path d="M68 76c10-8 19 8 29 0s18 8 29 0 19 6 28 0v9c-9 8-18-8-28 0s-19-8-29 0-19-8-29 0z" fill="#d9853e" />
            <circle cx="92" cy="66" r="6" fill="#f2d578" />
            <circle cx="122" cy="61" r="6" fill="#f2d578" />
            <circle cx="143" cy="71" r="5" fill="#e86a51" />
            <path d="M90 55c3-8 11-10 16-7-3 7-8 10-16 7M118 51c4-8 12-8 16-4-4 6-9 8-16 4" fill="#5a9654" />
          </>
        )}
      </svg>
      {photo && !imageFailed && (
        <img
          className="food-photo is-loaded"
          src={photo.src}
          alt=""
          loading="lazy"
          onError={() => setFailedImageUrl(photo.src)}
        />
      )}
      {photo?.sourceUrl && !imageFailed && (
        <a
          className="food-photo-credit"
          href={photo.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Photo source for ${foodName}`}
          onClick={event => event.stopPropagation()}
        >
          Wikipedia
        </a>
      )}
      {!curatedImage && photoLookupComplete && (!photo || imageFailed) && (
        <span className="food-photo-unavailable" aria-hidden="true">
          Photo unavailable
        </span>
      )}
      <span className="food-illustration-label" aria-hidden="true">
        {categoryEmojis[category] || "🍽️"} {category || "Fresh food"}
      </span>
    </div>
  );
}
