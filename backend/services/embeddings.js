const axios = require('axios');
const MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-3-large';
const OPENAI_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_KEY) console.warn('OPENAI_API_KEY not set; embeddings will fail');

async function getEmbedding(text) {
  if (!OPENAI_KEY) throw new Error('OPENAI_API_KEY not set');
  const res = await axios.post('https://api.openai.com/v1/embeddings', {
    model: MODEL,
    input: text
  }, {
    headers: { 'Authorization': `Bearer ${OPENAI_KEY}`, 'Content-Type': 'application/json' }
  });
  return res.data.data[0].embedding;
}

module.exports = { getEmbedding };
