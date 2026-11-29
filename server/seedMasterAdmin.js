/**
 * One-time seed script to create the Master Admin account.
 * Does NOT wipe any existing data.
 *
 * Usage:  node seedMasterAdmin.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function seedMasterAdmin() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected.');

    const existing = await User.findOne({ role: 'master_admin' });
    if (existing) {
      console.log(`⚠️  A Master Admin already exists: ${existing.email}`);
      console.log('   No changes made.');
      process.exit(0);
    }

    const masterAdmin = new User({
      name: 'Master Admin',
      email: 'master@brewhaven.com',
      password: 'BrewHaven@Master2026',
      role: 'master_admin',
      status: 'active'
    });
    await masterAdmin.save();

    console.log('🎉 Master Admin created successfully!');
    console.log('   Email:    master@brewhaven.com');
    console.log('   Password: BrewHaven@Master2026');
    console.log('   Role:     master_admin');
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed:', error.message);
    process.exit(1);
  }
}

seedMasterAdmin();
