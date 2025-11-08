const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const EventEmitter = require('events');
const bcrypt = require('bcryptjs');

class DatabaseEmitter extends EventEmitter {}
const dbEmitter = new DatabaseEmitter();

let db;

function init() {
  return new Promise((resolve, reject) => {
    const dbPath = path.join(__dirname, 'parking.db');
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        reject(err);
        return;
      }
      
      // Enable foreign keys
      db.run('PRAGMA foreign_keys = ON');
      
      // Create tables
      db.serialize(() => {
        // Parking lots table
        db.run(`CREATE TABLE IF NOT EXISTS parking_lots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          address TEXT NOT NULL,
          latitude REAL NOT NULL,
          longitude REAL NOT NULL,
          opening_hours TEXT NOT NULL,
          hourly_rate REAL NOT NULL,
          total_spaces INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Parking spaces table
        db.run(`CREATE TABLE IF NOT EXISTS parking_spaces (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          parking_lot_id INTEGER NOT NULL,
          space_number TEXT NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('FREE', 'RESERVED', 'OCCUPIED')),
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (parking_lot_id) REFERENCES parking_lots(id) ON DELETE CASCADE,
          UNIQUE(parking_lot_id, space_number)
        )`);
        
        // Availability snapshots (for history/audit)
        db.run(`CREATE TABLE IF NOT EXISTS availability_snapshots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          parking_lot_id INTEGER NOT NULL,
          free_count INTEGER NOT NULL,
          reserved_count INTEGER NOT NULL,
          occupied_count INTEGER NOT NULL,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (parking_lot_id) REFERENCES parking_lots(id)
        )`);
        
        // Reservations table
        db.run(`CREATE TABLE IF NOT EXISTS reservations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          parking_space_id INTEGER NOT NULL,
          parking_lot_id INTEGER NOT NULL,
          user_name TEXT NOT NULL,
          user_email TEXT NOT NULL,
          user_phone TEXT,
          start_time DATETIME NOT NULL,
          end_time DATETIME NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('ACTIVE', 'CANCELLED', 'COMPLETED')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (parking_space_id) REFERENCES parking_spaces(id),
          FOREIGN KEY (parking_lot_id) REFERENCES parking_lots(id)
        )`);
        
        // Admin users table
        db.run(`CREATE TABLE IF NOT EXISTS admin_users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Create indexes for performance
        db.run(`CREATE INDEX IF NOT EXISTS idx_parking_lots_location 
          ON parking_lots(latitude, longitude)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_spaces_lot_status 
          ON parking_spaces(parking_lot_id, status)`);
        
        // Insert default admin user (password: admin123)
        db.get('SELECT COUNT(*) as count FROM admin_users WHERE username = ?', ['admin'], (err, row) => {
          if (err) {
            console.error('Error checking admin user:', err);
            return;
          }
          if (row.count === 0) {
            const passwordHash = bcrypt.hashSync('admin123', 10);
            db.run(`INSERT INTO admin_users (username, password_hash) 
              VALUES (?, ?)`, ['admin', passwordHash], (err) => {
              if (err) console.error('Error creating admin user:', err);
              else console.log('Admin user created: admin/admin123');
            });
          }
        });
        
        // Seed some sample data if needed
        seedSampleData().then(() => {
          resolve();
        }).catch(reject);
      });
    });
  });
}

function seedSampleData() {
  return new Promise((resolve, reject) => {
    db.get('SELECT COUNT(*) as count FROM parking_lots', (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      
      if (row.count === 0) {
        // Sample parking lots en Viña del Mar, Chile
        const sampleLots = [
          {
            name: 'Estacionamiento Marina Arauco',
            address: 'Av. Libertad 1348, Viña del Mar',
            latitude: -33.0189,
            longitude: -71.5524,
            opening_hours: '09:00 - 22:00',
            hourly_rate: 2500,
            total_spaces: 80
          },
          {
            name: 'Parking Costanera',
            address: 'Av. Marina, frente al Casino',
            latitude: -33.0250,
            longitude: -71.5512,
            opening_hours: '24/7',
            hourly_rate: 3000,
            total_spaces: 60
          },
          {
            name: 'Estacionamiento Reloj de Flores',
            address: 'Av. Marina s/n, Viña del Mar',
            latitude: -33.0220,
            longitude: -71.5520,
            opening_hours: '08:00 - 20:00',
            hourly_rate: 2000,
            total_spaces: 40
          },
          {
            name: 'Parking Centro Viña',
            address: 'Av. Valparaíso 639, Viña del Mar',
            latitude: -33.0246,
            longitude: -71.5518,
            opening_hours: '08:00 - 22:00',
            hourly_rate: 2200,
            total_spaces: 50
          },
          {
            name: 'Estacionamiento Mall Plaza Viña',
            address: 'Av. Libertad 250, Viña del Mar',
            latitude: -33.0265,
            longitude: -71.5505,
            opening_hours: '10:00 - 23:00',
            hourly_rate: 1800,
            total_spaces: 150
          },
          {
            name: 'Parking Estación Viña',
            address: 'Av. España 2750, Viña del Mar',
            latitude: -33.0290,
            longitude: -71.5490,
            opening_hours: '06:00 - 23:00',
            hourly_rate: 2000,
            total_spaces: 45
          },
          {
            name: 'Estacionamiento Caleta Abarca',
            address: 'Caleta Abarca, Viña del Mar',
            latitude: -33.0150,
            longitude: -71.5550,
            opening_hours: '07:00 - 21:00',
            hourly_rate: 2500,
            total_spaces: 35
          },
          {
            name: 'Parking Quinta Vergara',
            address: 'Av. Quinta Vergara, Viña del Mar',
            latitude: -33.0280,
            longitude: -71.5530,
            opening_hours: '08:00 - 20:00',
            hourly_rate: 1800,
            total_spaces: 55
          },
          {
            name: 'Estacionamiento Cerro Castillo',
            address: 'Camino Internacional, Viña del Mar',
            latitude: -33.0200,
            longitude: -71.5480,
            opening_hours: '09:00 - 19:00',
            hourly_rate: 2000,
            total_spaces: 30
          },
          {
            name: 'Parking 15 Norte',
            address: 'Av. 15 Norte, Viña del Mar',
            latitude: -33.0300,
            longitude: -71.5500,
            opening_hours: '07:00 - 22:00',
            hourly_rate: 2200,
            total_spaces: 42
          }
        ];
        
        const insertLot = db.prepare(`INSERT INTO parking_lots 
          (name, address, latitude, longitude, opening_hours, hourly_rate, total_spaces)
          VALUES (?, ?, ?, ?, ?, ?, ?)`);
        
        let lotsInserted = 0;
        sampleLots.forEach((lot, index) => {
          insertLot.run(
            lot.name, lot.address, lot.latitude, lot.longitude,
            lot.opening_hours, lot.hourly_rate, lot.total_spaces,
            function(err) {
              if (err) {
                reject(err);
                return;
              }
              
              const lotId = this.lastID;
              
              // Create parking spaces for this lot
              const insertSpace = db.prepare(`INSERT INTO parking_spaces 
                (parking_lot_id, space_number, status)
                VALUES (?, ?, ?)`);
              
              for (let i = 1; i <= lot.total_spaces; i++) {
                const status = i <= lot.total_spaces * 0.3 ? 'OCCUPIED' : 
                              i <= lot.total_spaces * 0.5 ? 'RESERVED' : 'FREE';
                insertSpace.run(lotId, `A${i}`, status);
              }
              
              insertSpace.finalize();
              
              lotsInserted++;
              if (lotsInserted === sampleLots.length) {
                insertLot.finalize();
                resolve();
              }
            }
          );
        });
      } else {
        resolve();
      }
    });
  });
}

function getParkingLotsByBBox(minLat, minLng, maxLat, maxLng) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        pl.id,
        pl.name,
        pl.address,
        pl.latitude,
        pl.longitude,
        pl.opening_hours,
        pl.hourly_rate,
        pl.total_spaces,
        COUNT(CASE WHEN ps.status = 'FREE' THEN 1 END) as free_count,
        COUNT(CASE WHEN ps.status = 'RESERVED' THEN 1 END) as reserved_count,
        COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) as occupied_count
      FROM parking_lots pl
      LEFT JOIN parking_spaces ps ON pl.id = ps.parking_lot_id
      WHERE pl.latitude BETWEEN ? AND ?
        AND pl.longitude BETWEEN ? AND ?
      GROUP BY pl.id
      ORDER BY pl.name
    `;
    
    db.all(query, [minLat, maxLat, minLng, maxLng], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
}

function getParkingLotById(id) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        pl.id,
        pl.name,
        pl.address,
        pl.latitude,
        pl.longitude,
        pl.opening_hours,
        pl.hourly_rate,
        pl.total_spaces,
        COUNT(CASE WHEN ps.status = 'FREE' THEN 1 END) as free_count,
        COUNT(CASE WHEN ps.status = 'RESERVED' THEN 1 END) as reserved_count,
        COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) as occupied_count
      FROM parking_lots pl
      LEFT JOIN parking_spaces ps ON pl.id = ps.parking_lot_id
      WHERE pl.id = ?
      GROUP BY pl.id
    `;
    
    db.get(query, [id], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row);
    });
  });
}

function getAllParkingLots() {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT 
        pl.id,
        pl.name,
        pl.address,
        pl.latitude,
        pl.longitude,
        pl.opening_hours,
        pl.hourly_rate,
        pl.total_spaces,
        COUNT(CASE WHEN ps.status = 'FREE' THEN 1 END) as free_count,
        COUNT(CASE WHEN ps.status = 'RESERVED' THEN 1 END) as reserved_count,
        COUNT(CASE WHEN ps.status = 'OCCUPIED' THEN 1 END) as occupied_count
      FROM parking_lots pl
      LEFT JOIN parking_spaces ps ON pl.id = ps.parking_lot_id
      GROUP BY pl.id
      ORDER BY pl.name
    `;
    
    db.all(query, [], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
}

function getParkingSpacesByLotId(lotId) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT id, space_number, status, updated_at
      FROM parking_spaces
      WHERE parking_lot_id = ?
      ORDER BY space_number
    `;
    
    db.all(query, [lotId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
}

function updateSpaceStatus(spaceId, status) {
  return new Promise((resolve, reject) => {
    if (!['FREE', 'RESERVED', 'OCCUPIED'].includes(status)) {
      reject(new Error('Invalid status'));
      return;
    }
    
    // Get parking lot id before update
    db.get('SELECT parking_lot_id FROM parking_spaces WHERE id = ?', [spaceId], (err, spaceRow) => {
      if (err) {
        reject(err);
        return;
      }
      
      if (!spaceRow) {
        reject(new Error('Space not found'));
        return;
      }
      
      const lotId = spaceRow.parking_lot_id;
      
      // Update space status
      db.run(
        'UPDATE parking_spaces SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, spaceId],
        function(err) {
          if (err) {
            reject(err);
            return;
          }
          
          // Get updated counts
          getParkingLotById(lotId).then(updatedLot => {
            // Save snapshot
            db.run(
              `INSERT INTO availability_snapshots 
                (parking_lot_id, free_count, reserved_count, occupied_count)
                VALUES (?, ?, ?, ?)`,
              [lotId, updatedLot.free_count, updatedLot.reserved_count, updatedLot.occupied_count],
              (err) => {
                if (err) console.error('Error saving snapshot:', err);
              }
            );
            
            // Emit event for SSE
            dbEmitter.emit('availabilityChanged', {
              parkingLotId: lotId,
              freeCount: updatedLot.free_count,
              reservedCount: updatedLot.reserved_count,
              occupiedCount: updatedLot.occupied_count
            });
            
            resolve({
              spaceId,
              status,
              parkingLot: updatedLot
            });
          }).catch(reject);
        }
      );
    });
  });
}

function createReservation(parkingSpaceId, parkingLotId, userData, startTime, endTime) {
  return new Promise((resolve, reject) => {
    // First check if space is available
    db.get('SELECT status FROM parking_spaces WHERE id = ?', [parkingSpaceId], (err, spaceRow) => {
      if (err) {
        reject(err);
        return;
      }
      
      if (!spaceRow) {
        reject(new Error('Space not found'));
        return;
      }
      
      if (spaceRow.status !== 'FREE') {
        reject(new Error('Space is not available for reservation'));
        return;
      }
      
      // Create reservation
      db.run(
        `INSERT INTO reservations 
          (parking_space_id, parking_lot_id, user_name, user_email, user_phone, start_time, end_time, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
        [parkingSpaceId, parkingLotId, userData.name, userData.email, userData.phone, startTime, endTime],
        function(err) {
          if (err) {
            reject(err);
            return;
          }
          
          // Update space status to RESERVED
          db.run(
            'UPDATE parking_spaces SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            ['RESERVED', parkingSpaceId],
            (err) => {
              if (err) {
                reject(err);
                return;
              }
              
              // Get updated parking lot counts
              getParkingLotById(parkingLotId).then(updatedLot => {
                // Save snapshot
                db.run(
                  `INSERT INTO availability_snapshots 
                    (parking_lot_id, free_count, reserved_count, occupied_count)
                    VALUES (?, ?, ?, ?)`,
                  [parkingLotId, updatedLot.free_count, updatedLot.reserved_count, updatedLot.occupied_count],
                  (err) => {
                    if (err) console.error('Error saving snapshot:', err);
                  }
                );
                
                // Emit event for SSE
                dbEmitter.emit('availabilityChanged', {
                  parkingLotId: parkingLotId,
                  freeCount: updatedLot.free_count,
                  reservedCount: updatedLot.reserved_count,
                  occupiedCount: updatedLot.occupied_count
                });
                
                const reservationId = this.lastID;
                resolve({
                  reservationId: reservationId,
                  parkingLot: updatedLot
                });
              }).catch(reject);
            }
          );
        }
      );
    });
  });
}

function getFreeSpaceByLotId(lotId) {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT id, space_number, status
      FROM parking_spaces
      WHERE parking_lot_id = ? AND status = 'FREE'
      ORDER BY space_number
      LIMIT 1
    `;
    
    db.get(query, [lotId], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row);
    });
  });
}

function getAdminByUsername(username) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM admin_users WHERE username = ?', [username], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row);
    });
  });
}

function close() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    } else {
      resolve();
    }
  });
}

module.exports = {
  init,
  close,
  getParkingLotsByBBox,
  getParkingLotById,
  getAllParkingLots,
  getParkingSpacesByLotId,
  updateSpaceStatus,
  createReservation,
  getFreeSpaceByLotId,
  getAdminByUsername,
  dbEmitter
};
