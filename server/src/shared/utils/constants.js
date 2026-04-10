/**
 * Application-wide constants — enums, role names, order statuses.
 */

const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  RESTAURANT: 'restaurant',
  RIDER: 'rider',
  ADMIN: 'admin',
});

const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',             // Order placed, awaiting restaurant confirmation
  CONFIRMED: 'confirmed',         // Restaurant accepted
  PREPARING: 'preparing',         // Kitchen actively preparing
  READY: 'ready',                 // Food is ready for pickup
  PICKED_UP: 'picked_up',        // Rider has picked up
  ON_THE_WAY: 'on_the_way',      // Rider en route to customer
  DELIVERED: 'delivered',         // Successfully delivered
  CANCELLED: 'cancelled',        // Cancelled by customer/restaurant/system
});

const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});

const VERIFICATION_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

const VEHICLE_TYPES = Object.freeze({
  BICYCLE: 'bicycle',
  MOTORCYCLE: 'motorcycle',
  CAR: 'car',
  SCOOTER: 'scooter',
});

const QUEUE_NAMES = Object.freeze({
  ORDER_NEW: 'order.new',
  ORDER_STATUS_CHANGED: 'order.status-changed',
  RIDER_ASSIGN: 'rider.assign',
  RIDER_LOCATION_UPDATE: 'rider.location-update',
});

const SOCKET_EVENTS = Object.freeze({
  // Order events
  ORDER_NEW: 'order:new',
  ORDER_STATUS_UPDATE: 'order:status-update',
  ORDER_CANCELLED: 'order:cancelled',

  // Rider events
  RIDER_LOCATION: 'rider:location',
  RIDER_NEW_ASSIGNMENT: 'rider:new-assignment',
  RIDER_ASSIGNMENT_ACCEPTED: 'rider:assignment-accepted',
  RIDER_ASSIGNMENT_REJECTED: 'rider:assignment-rejected',

  // Notification events
  NOTIFICATION: 'notification',
  SOUND_ALERT: 'sound:alert',

  // Admin events
  VERIFICATION_NEW: 'verification:new',
  STATS_UPDATE: 'stats:update',
});

module.exports = {
  ROLES,
  ORDER_STATUS,
  PAYMENT_STATUS,
  VERIFICATION_STATUS,
  VEHICLE_TYPES,
  QUEUE_NAMES,
  SOCKET_EVENTS,
};
