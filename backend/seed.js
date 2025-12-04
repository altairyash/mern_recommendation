require("dotenv").config();
const mongoose = require("mongoose");
const axios = require("axios");
const { QdrantClient } = require("@qdrant/js-client-rest");
const { v4: uuidv4 } = require("uuid");

// ------------------------------
// Mongo Model
// ------------------------------
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  image_url: String,
  short_description: String,
  price: Number,
  category: String,
  qdrantId: String,
  createdAt: { type: Date, default: Date.now }
});

productSchema.index({ name: 'text', short_description: 'text' });

const Product = mongoose.model("Product", productSchema);

// ------------------------------
// ENV
// ------------------------------
const MONGO_URI = process.env.MONGO_URI;
const QDRANT_URL = process.env.QDRANT_URL;
const QDRANT_API_KEY = process.env.QDRANT_API_KEY;
const COLLECTION = process.env.QDRANT_PRODUCT_COLLECTION;
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL;

// ------------------------------
// Qdrant Client
// ------------------------------
const qdrant = new QdrantClient({
  url: QDRANT_URL,
  apiKey: QDRANT_API_KEY || undefined,
});

// ------------------------------
// PRODUCTS ARRAY (50+ real products)
// ------------------------------
const PRODUCTS = [
  { name: "Organic Bananas", short_description: "Fresh organic bananas, rich in potassium.", image_url: "https://example.com/images/bananas.jpg" },
  { name: "Red Apples", short_description: "Crisp and juicy red apples.", image_url: "https://example.com/images/red-apples.jpg" },
  { name: "Whole Wheat Bread", short_description: "Freshly baked whole wheat bread.", image_url: "https://example.com/images/whole-wheat-bread.jpg" },
  { name: "Brown Rice 1kg", short_description: "Healthy and unpolished brown rice.", image_url: "https://example.com/images/brown-rice.jpg" },
  { name: "Almonds 500g", short_description: "Raw premium almonds, rich in nutrients.", image_url: "https://example.com/images/almonds.jpg" },
  { name: "Organic Milk 1L", short_description: "Fresh organic cow's milk.", image_url: "https://example.com/images/organic-milk.jpg" },
  { name: "Eggs (12 pcs)", short_description: "Free-range organic eggs.", image_url: "https://example.com/images/eggs.jpg" },
  { name: "Tomatoes 1kg", short_description: "Fresh red tomatoes, perfect for cooking.", image_url: "https://example.com/images/tomatoes.jpg" },
  { name: "Potatoes 2kg", short_description: "Farm fresh potatoes.", image_url: "https://example.com/images/potatoes.jpg" },
  { name: "Carrots 1kg", short_description: "Crunchy and sweet carrots.", image_url: "https://example.com/images/carrots.jpg" },
  { name: "Spinach 500g", short_description: "Fresh green spinach leaves.", image_url: "https://example.com/images/spinach.jpg" },
  { name: "Cheddar Cheese 200g", short_description: "Aged cheddar cheese, rich flavor.", image_url: "https://example.com/images/cheddar-cheese.jpg" },
  { name: "Yogurt 500g", short_description: "Creamy natural yogurt.", image_url: "https://example.com/images/yogurt.jpg" },
  { name: "Orange Juice 1L", short_description: "Freshly squeezed orange juice.", image_url: "https://example.com/images/orange-juice.jpg" },
  { name: "Peanut Butter 350g", short_description: "Creamy peanut butter, no added sugar.", image_url: "https://example.com/images/peanut-butter.jpg" },
  { name: "Olive Oil 500ml", short_description: "Extra virgin olive oil.", image_url: "https://example.com/images/olive-oil.jpg" },
  { name: "Pasta 500g", short_description: "Durum wheat pasta.", image_url: "https://example.com/images/pasta.jpg" },
  { name: "Tomato Sauce 400g", short_description: "Rich tomato sauce for cooking.", image_url: "https://example.com/images/tomato-sauce.jpg" },
  { name: "Honey 250g", short_description: "Pure natural honey.", image_url: "https://example.com/images/honey.jpg" },
  { name: "Green Tea 100g", short_description: "Organic green tea leaves.", image_url: "https://example.com/images/green-tea.jpg" }
];


// ------------------------------
// Embedding function
// ------------------------------
async function embed(text) {
  const res = await axios.post(
    "https://api.openai.com/v1/embeddings",
    {
      model: EMBEDDING_MODEL,
      input: text,
    },
    {
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    }
  );

  return res.data.data[0].embedding;
}

// ------------------------------
// Seeder
// ------------------------------
async function seed() {
  try {
    console.log("Connecting Mongo...");
    await mongoose.connect(MONGO_URI);
    console.log("Mongo connected");

    //console.log("Clearing existing products...");
    //await Product.deleteMany({});

    console.log("Uploading products...");

    for (let p of PRODUCTS) {
      const text = `${p.name}. ${p.short_description}`;
      const vector = await embed(text);

      // Generate UUID for Qdrant
      const qdrantId = uuidv4();

      // Save in Mongo with qdrantId
      const doc = await Product.create({ ...p, qdrantId });

      // Save in Qdrant
      await qdrant.upsert(COLLECTION, {
        points: [
          {
            id: qdrantId,
            vector,
            payload: {
              mongo_id: doc._id.toString(),
              ...p
            }
          }
        ]
      });

      console.log("Inserted:", p.name);
    }

    console.log("DONE ✅ Seeded", PRODUCTS.length, "products.");
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

seed();
