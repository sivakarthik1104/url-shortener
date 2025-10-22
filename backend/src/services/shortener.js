const { customAlphabet } = require('nanoid');
const Url = require('../models/Url');
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const nanoid = customAlphabet(alphabet, 7);
const MAX_TRIES = 5;

async function generateUniqueShortId() {
  for (let i = 0; i < MAX_TRIES; i++) {
    const id = nanoid();
    const exists = await Url.exists({ shortId: id });
    if (!exists) return id;
  }
  throw new Error('Failed to generate unique shortId');
}

module.exports = { generateUniqueShortId };
