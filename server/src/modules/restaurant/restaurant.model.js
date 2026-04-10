const mongoose = require('mongoose');
const { VERIFICATION_STATUS } = require('../../shared/utils/constants');

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    cuisine: [
      {
        type: String,
        trim: true,
      },
    ],
    phone: {
      type: String,
      required: [true, 'Restaurant phone is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true },
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    images: [
      {
        url: { type: String },
        publicId: { type: String },
      },
    ],
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    operatingHours: {
      monday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
      tuesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
      wednesday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
      thursday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
      friday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
      saturday: { open: String, close: String, isClosed: { type: Boolean, default: false } },
      sunday: { open: String, close: String, isClosed: { type: Boolean, default: true } },
    },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    deliveryRadius: {
      type: Number,
      default: 5, // km
    },
    minOrderAmount: {
      type: Number,
      default: 0,
    },
    deliveryFee: {
      type: Number,
      default: 30,
    },
    avgPrepTime: {
      type: Number,
      default: 30, // minutes
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(VERIFICATION_STATUS),
      default: VERIFICATION_STATUS.PENDING,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    fssaiLicense: {
      type: String,
      default: '',
    },
    gstNumber: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial index for nearby restaurant queries
restaurantSchema.index({ location: '2dsphere' });
restaurantSchema.index({ 'rating.average': -1 });
restaurantSchema.index({ cuisine: 1 });

const Restaurant = mongoose.model('Restaurant', restaurantSchema);

module.exports = Restaurant;
