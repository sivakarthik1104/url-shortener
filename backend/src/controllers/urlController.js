const { isURL } = require('validator');
const Url = require('../models/Url');
const { cacheGet, cacheSet } = require('../services/cache');
const { generateUniqueShortId } = require('../services/shortener');
const { detect } = require('detect-browser');
const geoip = require('geoip-lite');
const { validationResult } = require('express-validator');

// Constants
const CACHE_TTL = parseInt(process.env.CACHE_TTL_SECONDS || '86400', 10);
const DEFAULT_EXPIRY_DAYS = 30;

// Helper function to get client IP
const getClientIp = (req) => {
  return req.headers['x-forwarded-for'] || 
         req.connection?.remoteAddress || 
         req.socket?.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null);
};

// Helper function to get device type
const getDeviceType = (userAgent) => {
  if (!userAgent) return 'other';
  
  const ua = userAgent.toLowerCase();
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobile))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|android|iphone|ipod|iemobile|opera mini/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
};

async function shorten(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        errors: errors.array() 
      });
    }

    const { 
      longUrl, 
      customAlias, 
      title, 
      description, 
      tags = [],
      isPrivate = false,
      password,
      expiresInDays = DEFAULT_EXPIRY_DAYS
    } = req.body;

    // Check if custom alias is available if provided
    if (customAlias) {
      const isAvailable = await Url.isShortIdAvailable(customAlias);
      if (!isAvailable) {
        return res.status(409).json({ 
          success: false,
          message: 'Custom alias is already in use' 
        });
      }
    }

    // Generate short ID if not provided
    const shortId = customAlias || (await generateUniqueShortId());
    
    // Calculate expiration date if needed
    const expiresAt = expiresInDays 
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) 
      : null;

    // Create URL document
    const urlData = {
      shortId,
      longUrl,
      title,
      description,
      tags: Array.isArray(tags) ? tags : [tags],
      isPrivate,
      expiresAt,
      user: req.user?.id
    };

    // Add password if provided for private URLs
    if (isPrivate && password) {
      urlData.password = password;
    }

    const url = await Url.create(urlData);

    // Cache the URL
    await cacheSet(`short:${shortId}`, JSON.stringify({
      longUrl,
      isPrivate,
      hasPassword: !!password
    }), CACHE_TTL);

    // Prepare response
    const response = {
      success: true,
      data: {
        shortId: url.shortId,
        shortUrl: `${process.env.BASE_URL}/${url.shortId}`,
        longUrl: url.longUrl,
        title: url.title,
        isPrivate: url.isPrivate,
        expiresAt: url.expiresAt,
        createdAt: url.createdAt
      }
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Error shortening URL:', error);
    next(error);
  }
}

async function redirect(req, res, next) {
  try {
    const { shortId } = req.params;
    const cacheKey = `short:${shortId}`;
    
    // Check cache first
    const cached = await cacheGet(cacheKey);
    let urlData = cached ? JSON.parse(cached) : null;
    let url = null;

    // If not in cache, fetch from database
    if (!urlData) {
      url = await Url.findOne({ shortId });
      if (!url) {
        return res.status(404).json({ 
          success: false, 
          message: 'URL not found' 
        });
      }
      
      // Cache the URL data
      urlData = {
        longUrl: url.longUrl,
        isPrivate: url.isPrivate,
        hasPassword: !!url.password
      };
      await cacheSet(cacheKey, JSON.stringify(urlData), CACHE_TTL);
    }

    // Check if URL is private
    if (urlData.isPrivate) {
      // For private URLs, we need to check authentication and permissions
      if (!req.user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Authentication required' 
        });
      }
      
      // If URL is password protected, verify password
      if (urlData.hasPassword && !req.query.password) {
        return res.status(403).json({ 
          success: false, 
          message: 'Password is required to access this URL' 
        });
      }
      
      // Verify password if provided
      if (urlData.hasPassword && req.query.password) {
        const isMatch = await url.comparePassword(req.query.password);
        if (!isMatch) {
          return res.status(403).json({ 
            success: false, 
            message: 'Invalid password' 
          });
        }
      }
      
      // Check if the authenticated user is the owner
      if (url && url.user.toString() !== req.user.id) {
        return res.status(403).json({ 
          success: false, 
          message: 'You do not have permission to access this URL' 
        });
      }
    }
    
    // Check if URL has expired
    if (url?.expiresAt && new Date() > url.expiresAt) {
      return res.status(410).json({ 
        success: false, 
        message: 'This URL has expired' 
      });
    }

    // Track analytics in the background
    trackAnalytics(shortId, req).catch(console.error);
    
    // Redirect to the long URL
    return res.redirect(301, urlData.longUrl);

    // fallback to DB
    const urlDoc = await Url.findOne({ shortId });
    if (!urlDoc) return res.status(404).send('Not found');

    // set cache and redirect
    await cacheSet(cacheKey, urlDoc.longUrl, CACHE_TTL);
    updateClicks(shortId, req).catch(console.error);
    return res.redirect(urlDoc.longUrl);
  } catch (err) {
    next(err);
  }
}

// Async click updater
async function updateClicks(shortId, req) {
  const urlDoc = await Url.findOne({ shortId });
  if (!urlDoc) return;
  urlDoc.clicks = (urlDoc.clicks || 0) + 1;
  urlDoc.meta.lastClickAt = new Date();
  await urlDoc.save();

  // create click record
  await Click.create({
    urlId: urlDoc._id,
    ip: req.ip,
    userAgent: req.headers['user-agent'] || '',
    timestamp: new Date()
  });
}

async function analytics(req, res, next) {
  try {
    const { shortId } = req.params;
    const urlDoc = await Url.findOne({ shortId });
    if (!urlDoc) return res.status(404).json({ error: 'Not found' });

    const clicks = await Click.find({ urlId: urlDoc._id }).sort({ timestamp: -1 }).limit(100);
    return res.json({ shortId, longUrl: urlDoc.longUrl, clicksCount: urlDoc.clicks, clicks });
  } catch (err) {
    next(err);
  }
}

module.exports = { 
  shorten, 
  redirect, 
  getUrlAnalytics, 
  getUserUrls, 
  updateUrl, 
  deleteUrl 
};
