const mongoose = require('mongoose');

const siteConfigSchema = new mongoose.Schema(
  {
    upgradeThresholds: {
      type2: { type: Number, default: 500000 },
      type3: { type: Number, default: 2000000 },
    },
    companyDetails: {
      name: { type: String, default: 'WaterTreat Industries' },
      phone: { type: String, default: '+91-XXXXXXXXXX' },
      email: { type: String, default: 'info@watertreat.com' },
      address: { type: String },
      gst: { type: String },
    },
    paymentInstructions: {
      upi: { type: String },
      bankName: { type: String },
      accountNumber: { type: String },
      ifscCode: { type: String },
      accountHolder: { type: String },
    },
  },
  {
    timestamps: true,
  }
);

// Ensure only one config document exists
siteConfigSchema.statics.getConfig = async function () {
  let config = await this.findOne();
  if (!config) {
    config = await this.create({});
  }
  return config;
};

module.exports = mongoose.model('SiteConfig', siteConfigSchema);
