const express = require('express');
const router = express.Router();
const db = require('../database');
const auth = require('../middleware/auth');

// GET /api/admin/parking-lots - List all parking lots with spaces
router.get('/parking-lots', auth, async (req, res) => {
  try {
    const lots = await db.getAllParkingLots();
    
    // Get spaces for each lot
    const lotsWithSpaces = await Promise.all(
      lots.map(async (lot) => {
        const spaces = await db.getParkingSpacesByLotId(lot.id);
        return {
          ...lot,
          spaces
        };
      })
    );
    
    res.json(lotsWithSpaces);
  } catch (error) {
    console.error('Error fetching parking lots for admin:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/admin/spaces/:id/status
router.post('/spaces/:id/status', auth, async (req, res) => {
  try {
    const spaceId = parseInt(req.params.id);
    const { status } = req.body;
    
    if (isNaN(spaceId)) {
      return res.status(400).json({ error: 'Invalid space ID' });
    }
    
    if (!status || !['FREE', 'RESERVED', 'OCCUPIED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be FREE, RESERVED, or OCCUPIED' });
    }
    
    const result = await db.updateSpaceStatus(spaceId, status);
    
    res.json({
      success: true,
      space: {
        id: result.spaceId,
        status: result.status
      },
      parkingLot: result.parkingLot
    });
  } catch (error) {
    console.error('Error updating space status:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

module.exports = router;
