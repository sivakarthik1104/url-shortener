const mongoose = require('mongoose');
const { isURL } = require('validator');

const UrlSchema = new mongoose.Schema({
  // Required fields
  shortId: { 
    type: String, 
    index: true, 
    unique: true, 
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  longUrl: { 
    type: String, 
    required: [true, 'Long URL is required'],
    validate: [isURL, 'Please enter a valid URL']
  },
  
  // User association
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    index: true
  },
  
  // Analytics
  clicks: { 
    type: Number, 
    default: 0 
  },
  
  // Metadata
  title: {
    type: String,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  
  // Access control
  isPrivate: {
    type: Boolean,
    default: false
  },
  password: {
    type: String,
    select: false
  },
  
  // Expiration
  expiresAt: { 
    type: Date, 
    default: null,
    index: { expireAfterSeconds: 0 } // TTL index
  },
  
  // Timestamps
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  },
  
  // Analytics metadata
  meta: {
    lastClickAt: Date,
    userAgent: [String],
    referrers: [{
      url: String,
      count: { type: Number, default: 1 }
    }],
    locations: [{
      country: String,
      region: String,
      city: String,
      count: { type: Number, default: 1 }
    }],
    devices: {
      desktop: { type: Number, default: 0 },
      mobile: { type: Number, default: 0 },
      tablet: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    },
    browsers: [{
      name: String,
      version: String,
      count: { type: Number, default: 1 }
    }],
    operatingSystems: [{
      name: String,
      count: { type: Number, default: 1 }
    }]
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
UrlSchema.index({ userId: 1, createdAt: -1 });
UrlSchema.index({ 'meta.lastClickAt': -1 });
UrlSchema.index({ tags: 1 });

// Virtual for URL
UrlSchema.virtual('shortUrl').get(function() {
  return `${process.env.BASE_URL}/${this.shortId}`;
});

// Pre-save hook to ensure longUrl has a protocol
UrlSchema.pre('save', function(next) {
  if (this.longUrl && !/^https?:\/\//i.test(this.longUrl)) {
    this.longUrl = 'https://' + this.longUrl;
  }
  next();
});

// Method to increment clicks and update analytics
UrlSchema.methods.trackClick = async function(analytics = {}) {
  this.clicks += 1;
  this.meta.lastClickAt = new Date();
  
  // Update user agent tracking
  if (analytics.userAgent) {
    if (!this.meta.userAgent) this.meta.userAgent = [];
    this.meta.userAgent.push(analytics.userAgent);
  }
  
  // Update referrer tracking
  if (analytics.referrer) {
    const referrer = this.meta.referrers.find(r => r.url === analytics.referrer);
    if (referrer) {
      referrer.count += 1;
    } else {
      this.meta.referrers.push({ url: analytics.referrer, count: 1 });
    }
  }
  
  // Update location tracking
  if (analytics.location) {
    const { country, region, city } = analytics.location;
    const locationKey = `${country}-${region}-${city}`;
    let location = this.meta.locations.find(loc => 
      `${loc.country}-${loc.region}-${loc.city}` === locationKey
    );
    
    if (location) {
      location.count += 1;
    } else {
      this.meta.locations.push({ country, region, city, count: 1 });
    }
  }
  
  // Update device tracking
  if (analytics.device) {
    const deviceType = ['desktop', 'mobile', 'tablet'].includes(analytics.device.type) 
      ? analytics.device.type 
      : 'other';
    this.meta.devices[deviceType] += 1;
  }
  
  // Update browser tracking
  if (analytics.browser) {
    const { name, version } = analytics.browser;
    const browser = this.meta.browsers.find(b => 
      b.name === name && b.version === version
    );
    
    if (browser) {
      browser.count += 1;
    } else {
      this.meta.browsers.push({ name, version, count: 1 });
    }
  }
  
  // Update OS tracking
  if (analytics.os) {
    const os = this.meta.operatingSystems.find(os => os.name === analytics.os);
    if (os) {
      os.count += 1;
    } else {
      this.meta.operatingSystems.push({ name: analytics.os, count: 1 });
    }
  }
  
  return this.save();
};

// Static method to check if a short ID is available
UrlSchema.statics.isShortIdAvailable = async function(shortId) {
  const count = await this.countDocuments({ shortId });
  return count === 0;
};

module.exports = mongoose.model('Url', UrlSchema);
