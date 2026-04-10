const Joi = require('joi');

const createPaymentOrderSchema = Joi.object({
  orderId: Joi.string().hex().length(24).required(),
});

const verifyPaymentSchema = Joi.object({
  razorpayOrderId: Joi.string().trim().required(),
  razorpayPaymentId: Joi.string().trim().required(),
  razorpaySignature: Joi.string().trim().required(),
});

module.exports = {
  createPaymentOrderSchema,
  verifyPaymentSchema,
};
