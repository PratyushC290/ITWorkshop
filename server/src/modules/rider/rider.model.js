const mongoose = require('mongoose');
const { VERIFICATION_STATUS, VEHICLE_TYPES } = require('../../shared/utils/constants');

const riderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    vehicleType: {
      type: String,
      enum: Object.values(VEHICLE_TYPES),
      required: [true, 'Vehicle type is required'],
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle number is required'],
      trim: true,
    },
    drivingLicense: {
      type: String,
      required: [true, 'Driving license number is required'],
      trim: true,
    },
    currentLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
    },
    isAvailable: {
      type: Boolean,
      default: false,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(VERIFICATION_STATUS),
      default: VERIFICATION_STATUS.PENDING,
    },
    currentOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    totalDeliveries: {
      type: Number,
      default: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
    },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    documents: {
      profilePhoto: { url: String, publicId: String },
      licenseFront: { url: String, publicId: String },
      licenseBack: { url: String, publicId: String },
      vehicleRC: { url: String, publicId: String },
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial index for finding nearest riders
riderSchema.index({ currentLocation: '2dsphere' });
riderSchema.index({ isAvailable: 1, isVerified: 1 });

const Rider = mongoose.model('Rider', riderSchema);

module.exports = Rider;
