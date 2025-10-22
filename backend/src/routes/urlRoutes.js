const express = require('express');
const router = express.Router();
const { shorten, analytics } = require('../controllers/urlController');
const rateLimit = require('../middlewares/rateLimit');

router.post('/shorten', rateLimit, shorten);
router.get('/url/:shortId/analytics', analytics);

module.exports = router;
