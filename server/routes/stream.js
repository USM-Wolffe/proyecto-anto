const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/stream/availability
router.get('/availability', (req, res) => {
  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // Send initial connection message
  res.write(': connected\n\n');
  
  // Listen for availability changes
  const onAvailabilityChange = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };
  
  db.dbEmitter.on('availabilityChanged', onAvailabilityChange);
  
  // Clean up on client disconnect
  req.on('close', () => {
    db.dbEmitter.removeListener('availabilityChanged', onAvailabilityChange);
    res.end();
  });
});

module.exports = router;
