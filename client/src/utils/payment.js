import { paymentAPI } from '../api/order.api';
import { loadExternalScript } from './loadScript';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export const startRazorpayPayment = async ({ order, user, onSuccess }) => {
  // First check if Razorpay is already available globally (loaded via script tag in index.html)
  if (window.Razorpay) {
    console.log('[Razorpay] Found window.Razorpay, using it directly');
  } else {
    console.log('[Razorpay] Not found in window, attempting to load script');
    await loadExternalScript(RAZORPAY_SCRIPT_URL);
  }

  if (!window.Razorpay) {
    throw new Error('Razorpay checkout is unavailable right now');
  }

  console.log('[Razorpay] Creating payment order for order:', order._id);
  const { data: paymentData } = await paymentAPI.createOrder(order._id);
  const payment = paymentData.data;

  console.log('[Razorpay] Payment data received:', payment);

  return new Promise((resolve, reject) => {
    const razorpay = new window.Razorpay({
      key: payment.keyId,
      amount: payment.amount, // This is already in paise from server
      currency: payment.currency,
      name: 'Zomato Clone',
      description: `Order #${order._id.slice(-6).toUpperCase()}`,
      order_id: payment.razorpayOrderId,
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
        contact: user?.phone || '',
      },
      theme: {
        color: '#e23744',
      },
      modal: {
        ondismiss: () => {
          console.log('[Razorpay] Modal dismissed by user');
          reject(new Error('Payment cancelled before completion'));
        },
      },
      handler: async (response) => {
        console.log('[Razorpay] Payment handler called with response:', response);
        try {
          const verifyResponse = await paymentAPI.verify({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });

          console.log('[Razorpay] Payment verified:', verifyResponse);

          if (onSuccess) {
            await onSuccess(verifyResponse);
          }

          resolve(verifyResponse);
        } catch (error) {
          console.error('[Razorpay] Payment verification failed:', error);
          reject(error);
        }
      },
    });

    razorpay.on('payment.failed', (event) => {
      console.error('[Razorpay] Payment failed:', event);
      reject(new Error(event?.error?.description || 'Payment failed'));
    });

    console.log('[Razorpay] Opening Razorpay checkout');
    razorpay.open();
  });
};
