const { QdrantClient } = require("@qdrant/js-client-rest");

const PRODUCT_COLLECTION = process.env.QDRANT_PRODUCT_COLLECTION;
const UVG_COLLECTION = process.env.QDRANT_UVG_COLLECTION;
const QDRANT_URL = process.env.QDRANT_URL;
const QDRANT_API_KEY = process.env.QDRANT_API_KEY;

const client = new QdrantClient({ url: QDRANT_URL, apiKey: QDRANT_API_KEY });

// Ensure collections exist
async function ensureQdrantCollections() {
  try {
    const colInfo = await client.getCollections();
    const names = (colInfo.collections || []).map((c) => c.name);

    if (!names.includes(PRODUCT_COLLECTION)) {
      await client.createCollection({
        collection_name: PRODUCT_COLLECTION,
        vectors: { size: 1536, distance: "Cosine" },
      });
      console.log("Created collection", PRODUCT_COLLECTION);
    }

    if (!names.includes(UVG_COLLECTION)) {
      await client.createCollection({
        collection_name: UVG_COLLECTION,
        vectors: { size: 1536, distance: "Cosine" },
      });
      console.log("Created collection", UVG_COLLECTION);
    }
  } catch (err) {
    console.warn("ensureQdrantCollections warning:", err.message);
  }
}

// Upsert product
async function upsertProductVector(productId, vector, payload = {}) {
  await client.upsert({
    collection_name: PRODUCT_COLLECTION,
    points: [{ id: productId, vector, payload }],
  });
}

// Upsert or update user
async function upsertUserVector(userId, vector, totalWeight = 0, qdrantId) {
  await client.upsert({
    collection_name: UVG_COLLECTION,
    points: [
      {
        id: qdrantId, // always use id
        vector,
        payload: { userId, totalWeight },
      },
    ],
  });
}

// Get user point
async function getUserPoint(userId) {
  try {
    const res = await client.scroll(UVG_COLLECTION, {
      "filter": {
    "must": [
      {
        "key": "name",
        "match": {
          "value": userId
        }
      }
    ]
  },
  "limit": 2,
  "with_vector": true
    });
    console.log("res", res);
    return res.points[0] || null; // returns { id, vector, payload }
  } catch (err) {
    return null;
  }
}

// Search products
async function searchProducts(vector, top = 10) {
  const res = await client.search("products", {
  vector,       // embedding vector
  limit: top,      
})
  return res; // [{ id, payload, score }]
}

module.exports = {
  client,
  ensureQdrantCollections,
  upsertProductVector,
  upsertUserVector,
  getUserPoint,
  searchProducts,
};
