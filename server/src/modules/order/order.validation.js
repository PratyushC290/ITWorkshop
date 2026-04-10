const Joi = require('joi');

const placeOrderSchema = Joi.object({
  restaurantId: Joi.string().hex().length(24).required(),
  items: Joi.array()
    .items(
      Joi.object({
        menuItem: Joi.string().hex().length(24).required(),
        quantity: Joi.number().integer().min(1).required(),
      })
    )
    .min(1)
    .required(),
  deliveryAddress: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    coordinates: Joi.object({
      type: Joi.string().valid('Point').default('Point'),
      coordinates: Joi.array().items(Joi.number()).length(2).required(),
    }).required(),
  }).required(),
  paymentMethod: Joi.string().valid('online', 'cod').default('online'),
  specialInstructions: Joi.string().trim().max(500).optional().allow(''),
});

const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid('confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'cancelled')
    .required(),
  note: Joi.string().trim().max(200).optional().allow(''),
  cancellationReason: Joi.string().trim().max(300).optional().allow(''),
});

module.exports = {
  placeOrderSchema,
  updateOrderStatusSchema,
};
