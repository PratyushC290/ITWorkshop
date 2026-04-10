const Joi = require('joi');

const createRestaurantSchema = Joi.object({
  name: Joi.string().trim().max(100).required(),
  description: Joi.string().trim().max(500).optional().allow(''),
  cuisine: Joi.array().items(Joi.string().trim()).min(1).required(),
  phone: Joi.string().trim().required(),
  email: Joi.string().email().optional().allow(''),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
  }).required(),
  location: Joi.object({
    type: Joi.string().valid('Point').default('Point'),
    coordinates: Joi.array().items(Joi.number()).length(2).required(),
  }).required(),
  deliveryRadius: Joi.number().min(1).max(50).default(5),
  minOrderAmount: Joi.number().min(0).default(0),
  deliveryFee: Joi.number().min(0).default(30),
  avgPrepTime: Joi.number().min(5).max(120).default(30),
  fssaiLicense: Joi.string().optional().allow(''),
  gstNumber: Joi.string().optional().allow(''),
});

const updateRestaurantSchema = Joi.object({
  name: Joi.string().trim().max(100).optional(),
  description: Joi.string().trim().max(500).optional().allow(''),
  cuisine: Joi.array().items(Joi.string().trim()).optional(),
  phone: Joi.string().trim().optional(),
  email: Joi.string().email().optional().allow(''),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
  }).optional(),
  location: Joi.object({
    type: Joi.string().valid('Point').default('Point'),
    coordinates: Joi.array().items(Joi.number()).length(2).required(),
  }).optional(),
  deliveryRadius: Joi.number().min(1).max(50).optional(),
  minOrderAmount: Joi.number().min(0).optional(),
  deliveryFee: Joi.number().min(0).optional(),
  avgPrepTime: Joi.number().min(5).max(120).optional(),
  isOpen: Joi.boolean().optional(),
  operatingHours: Joi.object().optional(),
  fssaiLicense: Joi.string().optional().allow(''),
  gstNumber: Joi.string().optional().allow(''),
});

const menuItemSchema = Joi.object({
  name: Joi.string().trim().max(100).required(),
  description: Joi.string().trim().max(300).optional().allow(''),
  price: Joi.number().min(0).required(),
  category: Joi.string().trim().required(),
  isVeg: Joi.boolean().default(false),
  isAvailable: Joi.boolean().default(true),
  preparationTime: Joi.number().min(1).max(120).default(15),
  tags: Joi.array().items(Joi.string().trim()).optional(),
});

const updateMenuItemSchema = Joi.object({
  name: Joi.string().trim().max(100).optional(),
  description: Joi.string().trim().max(300).optional().allow(''),
  price: Joi.number().min(0).optional(),
  category: Joi.string().trim().optional(),
  isVeg: Joi.boolean().optional(),
  isAvailable: Joi.boolean().optional(),
  preparationTime: Joi.number().min(1).max(120).optional(),
  tags: Joi.array().items(Joi.string().trim()).optional(),
});

module.exports = {
  createRestaurantSchema,
  updateRestaurantSchema,
  menuItemSchema,
  updateMenuItemSchema,
};
