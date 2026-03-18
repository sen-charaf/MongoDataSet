const express = require("express");
const cors = require("cors");
const fs = require("fs");
const csv = require("csv-parser");
const { MongoClient } = require("mongodb");

const app = express();
app.use(cors());
app.use(express.json());

const MONGO_URI = process.env.MONGO_URI || "mongodb://pems-mongodb:27017/";
const DB_NAME = "pemsD7";
const COL_NAME = "sensors";

let db, collection;

// Connect to MongoDB
async function connectDB() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db(DB_NAME);
  collection = db.collection(COL_NAME);
}

connectDB().then(() => console.log("MongoDB connected"));

// ------------------ ROUTES ------------------

// Health check
app.get("/api/health", async (req, res) => {
  try {
    await db.command({ ping: 1 });
    res.json({ status: "ok", mongo: "connected" });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

// Load CSV into MongoDB
app.post("/api/load", async (req, res) => {
  const CSV_PATH = process.env.CSV_PATH || "/data/pemsD7.csv";

  if (!fs.existsSync(CSV_PATH)) {
    return res.status(404).json({ error: `CSV not found: ${CSV_PATH}` });
  }

  try {
    await collection.drop().catch(() => {});
    await collection.createIndex({ sensor_id: 1 }, { unique: true });
    await collection.createIndex({ location: "2dsphere" });

    const docs = [];

    fs.createReadStream(CSV_PATH)
      .pipe(csv())
      .on("data", (row) => {
        try {
          const lat = parseFloat(row.Latitude);
          const lng = parseFloat(row.Longitude);

          if (isNaN(lat) || isNaN(lng)) return;

          docs.push({
            sensor_id: String(row.ID).trim(),
            location: {
              type: "Point",
              coordinates: [lng, lat],
            },
            latitude: lat,
            longitude: lng,
            fwy: String(row.Fwy).trim(),
            direction: String(row.Dir).trim(),
            district: String(row.District).trim(),
          });
        } catch (err) {
          // skip bad rows
        }
      })
      .on("end", async () => {
        const result = await collection.insertMany(docs);
        res.json({ success: true, count: result.insertedCount });
      })
      .on("error", (err) => {
        res.status(500).json({ error: err.message });
      });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Get sensors with filters
app.get("/api/sensors", async (req, res) => {
  try {
    const q = {};
    const { fwy, direction } = req.query;

    if (fwy) q.fwy = fwy;
    if (direction) q.direction = direction;

    const data = await collection.find(q, { projection: { _id: 0 } }).toArray();

    res.json({ success: true, count: data.length, sensors: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single sensor
app.get("/api/sensors/:sensor_id", async (req, res) => {
  try {
    const doc = await collection.findOne(
      { sensor_id: req.params.sensor_id },
      { projection: { _id: 0 } }
    );

    if (!doc) return res.status(404).json({ error: "Not found" });

    res.json({ success: true, sensor: doc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Stats
app.get("/api/stats", async (req, res) => {
  try {
    const byFwy = await collection.aggregate([
      { $group: { _id: "$fwy", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray();

    const byDir = await collection.aggregate([
      { $group: { _id: "$direction", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]).toArray();

    const total = await collection.countDocuments();

    res.json({
      success: true,
      total,
      by_fwy: byFwy,
      by_direction: byDir
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all freeways
app.get("/api/freeways", async (req, res) => {
  try {
    const fwys = await collection.distinct("fwy");
    fwys.sort((a, b) => parseInt(a) - parseInt(b));

    res.json({ success: true, freeways: fwys });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server
const PORT = 5000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});