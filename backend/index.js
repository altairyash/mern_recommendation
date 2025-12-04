require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

const usersRouter = require('./routes/users');
const productsRouter = require('./routes/products');
const interactionsRouter = require('./routes/interactions');
const recommendRouter = require('./routes/recommend');
const cartRouter = require('./routes/cart');

const { ensureQdrantCollections } = require('./services/qdrant');

async function start() {
await mongoose.connect(process.env.MONGO_URI);
  console.log('Mongo connected');

  await ensureQdrantCollections();
  console.log('Qdrant collections ensured (if possible)');

  const app = express();
  app.use(cors());
  app.use(bodyParser.json());

  app.use('/api/users', usersRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/interact', interactionsRouter);
  app.use('/api/recommend', recommendRouter);
  app.use('/api/cart', cartRouter);

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
}

start().catch(err => { console.error(err); process.exit(1); });
