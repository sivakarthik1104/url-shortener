const mongoose = require('mongoose');

const ClickSchema = new mongoose.Schema({
  urlId: { type: mongoose.Schema.Types.ObjectId, ref: 'Url', required: true, index: true },
  timestamp: { type: Date, default: Date.now },
  ip: String,
  userAgent: String,
  country: String // optional, can be filled by geoip lookup
});

module.exports = mongoose.model('Click', ClickSchema);
