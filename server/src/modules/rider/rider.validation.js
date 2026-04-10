const Joi = require('joi');
const { VEHICLE_TYPES } = require('../../shared/utils/constants');

const createRiderProfileSchema = Joi.object({
  vehicleType: Joi.string()
    .valid(...Object.values(VEHICLE_TYPES))
    .required(),
  vehicleNumber: Joi.string().trim().required(),
  drivingLicense: Joi.string().trim().required(),
  isAvailable: Joi.boolean().optional(),
  isOnline: Joi.boolean().optional(),
  currentLocation: Joi.object({
    type: Joi.string().valid('Point').default('Point'),
    coordinates: Joi.array().items(Joi.number()).length(2).required(),
  }).optional(),
});

const updateLocationSchema = Joi.object({
  lat: Joi.number().min(-90).max(90).required(),
  lng: Joi.number().min(-180).max(180).required(),
});

const updateAvailabilitySchema = Joi.object({
  isAvailable: Joi.boolean().required(),
  isOnline: Joi.boolean().optional(),
});

module.exports = {
  createRiderProfileSchema,
  updateLocationSchema,
  updateAvailabilitySchema,
};
