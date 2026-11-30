// api/index.js - Vercel Serverless Handler (CommonJS to match server codebase)
require('dotenv').config({ path: require('path').join(__dirname, '../server/.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../server/uploads')));

// Routes
app.use('/api/auth', require('../server/routes/authRoutes'));
app.use('/api/products', require('../server/routes/productRoutes'));
app.use('/api/pos-config', require('../server/routes/posConfigRoutes'));
app.use('/api/orders', require('../server/routes/orderRoutes'));
app.use('/api/inventory', require('../server/routes/inventoryRoutes'));
app.use('/api/sessions', require('../server/routes/sessionRoutes'));

// Health check
app.get('/api', (req, res) => res.json({ status: 'ok', message: 'Brew Haven API Running' }));

// Global error handler
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// Connect to MongoDB (Vercel keeps functions warm, so guard against re-connecting)
let isConnected = false;
const connectDB = async () => {
  if (isConnected) return;
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    isConnected = true;
    console.log('MongoDB Connected');
  } catch (err) {
    console.error('MongoDB Connection Error:', err.message);
    throw err;
  }
};

module.exports = async (req, res) => {
  await connectDB();
  return app(req, res);
};
