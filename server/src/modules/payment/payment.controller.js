const paymentService = require('./payment.service');
const ApiResponse = require('../../shared/utils/ApiResponse');

const createPaymentOrder = async (req, res, next) => {
  try {
    const result = await paymentService.createPaymentOrder(req.user.id, req.body.orderId);
    ApiResponse.created(result, 'Payment order created').send(res);
  } catch (error) {
    next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const payment = await paymentService.verifyPayment(req.user.id, req.body);
    ApiResponse.ok(payment, 'Payment verified successfully').send(res);
  } catch (error) {
    next(error);
  }
};

const getPaymentByOrder = async (req, res, next) => {
  try {
    const payment = await paymentService.getPaymentByOrder(req.params.orderId, req.user);
    ApiResponse.ok(payment).send(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getPaymentByOrder,
};
