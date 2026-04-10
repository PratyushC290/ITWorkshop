const { consumeFromQueue } = require('../consumer');
const { QUEUE_NAMES, SOCKET_EVENTS } = require('../../shared/utils/constants');
const logger = require('../../shared/utils/logger');

/**
 * Calculate distance between two points using Haversine formula
 * @param {Array} coords1 - [lng, lat]
 * @param {Array} coords2 - [lng, lat]
 * @returns {Number} - Distance in kilometers
 */
const calculateDistance = (coords1, coords2) => {
  if (!coords1 || !coords2 || coords1.length !== 2 || coords2.length !== 2) return 9999;
  
  const [lng1, lat1] = coords1;
  const [lng2, lat2] = coords2;
  
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
};

/**
 * Calculate rider score based on multiple factors
 * Lower score = better candidate
 * @param {Object} rider - Rider object with location and stats
 * @param {Object} pickupLocation - Restaurant location
 * @param {Object} deliveryLocation - Customer delivery location
 * @returns {Object} - { score, rider, distance }
 */
const calculateRiderScore = (rider, pickupLocation, deliveryLocation) => {
  const pickupCoords = pickupLocation?.coordinates;
  const deliveryCoords = deliveryLocation?.coordinates;
  
  // Distance to restaurant (pickup)
  const pickupDistance = calculateDistance(
    rider.currentLocation?.coordinates,
    pickupCoords
  );
  
  // Distance to customer (delivery)
  const deliveryDistance = calculateDistance(
    rider.currentLocation?.coordinates,
    deliveryCoords
  );
  
  // Average distance (we care about both)
  const avgDistance = (pickupDistance + deliveryDistance) / 2;
  
  // Weight factors
  const DISTANCE_WEIGHT = 1.0;        // Primary factor
  const RATING_WEIGHT = 0.5;         // Higher rating = better
  const DELIVERIES_WEIGHT = -0.1;     // More deliveries today = might be tired
  const TOTAL_DELIVERIES_WEIGHT = -0.01; // More experience = better
  
  // Calculate weighted score
  // Lower is better, so we invert some factors
  const ratingScore = (rider.rating?.average || 0) * RATING_WEIGHT;
  const todayDeliveries = rider.todayDeliveries || 0;
  const totalDeliveries = rider.totalDeliveries || 0;
  
  const score = (avgDistance * DISTANCE_WEIGHT) - 
                ratingScore + 
                (todayDeliveries * DELIVERIES_WEIGHT) + 
                (totalDeliveries * TOTAL_DELIVERIES_WEIGHT);
  
  return {
    score,
    rider,
    pickupDistance: pickupDistance.toFixed(2),
    deliveryDistance: deliveryDistance.toFixed(2)
  };
};

/**
 * Find the best available rider using scoring algorithm
 * @param {Object} query - Base query filters
 * @param {Object} pickupLocation - Restaurant location
 * @param {Object} deliveryLocation - Delivery location
 * @returns {Object|null} - Best rider or null
 */
const findBestRider = async (Rider, query, pickupLocation, deliveryLocation) => {
  // Get all available riders
  const riders = await Rider.find(query).populate('userId', 'name email phone');
  
  if (riders.length === 0) return null;
  
  // Score all riders
  const scoredRiders = riders.map(rider => 
    calculateRiderScore(rider, pickupLocation, deliveryLocation)
  );
  
  // Sort by score (lower is better)
  scoredRiders.sort((a, b) => a.score - b.score);
  
  // Filter out riders too far (>10km from pickup)
  const maxPickupDistance = 10; // km
  const validRiders = scoredRiders.filter(r => 
    parseFloat(r.pickupDistance) <= maxPickupDistance
  );
  
  if (validRiders.length === 0) {
    // If no riders within 10km, still return the closest one
    logger.warn('No riders within 10km, using closest available');
    return scoredRiders[0]?.rider || null;
  }
  
  const best = validRiders[0];
  logger.info(
    `Best rider: ${best.rider.userId?.email} | ` +
    `Score: ${best.score.toFixed(2)} | ` +
    `Pickup: ${best.pickupDistance}km | ` +
    `Delivery: ${best.deliveryDistance}km`
  );
  
  return best.rider;
};

/**
 * Rider assignment worker — processes rider assignment requests.
 * Uses a smart scoring algorithm to find the best rider based on:
 * - Distance to pickup (restaurant)
 * - Distance to delivery location
 * - Rider rating
 * - Today's delivery count
 * - Total experience
 */
const startRiderWorker = async (io) => {
  const Rider = require('../../modules/rider/rider.model');
  const Order = require('../../modules/order/order.model');

  await consumeFromQueue(QUEUE_NAMES.RIDER_ASSIGN, async (data) => {
    const { orderId, restaurantId, pickupLocation, deliveryLocation } = data;
    logger.info(`Finding rider for order: ${orderId}`);

    try {
      const order = await Order.findById(orderId).select('status rider');
      if (!order) {
        logger.warn(`Order ${orderId} no longer exists. Skipping rider assignment.`);
        return;
      }
      if (order.rider) {
        logger.info(`Order ${orderId} already has an assigned rider. Skipping.`);
        return;
      }
      if (!['preparing', 'ready'].includes(order.status)) {
        logger.info(`Order ${orderId} is in status '${order.status}'. Skipping rider assignment.`);
        return;
      }

      // Base query for available riders
      const query = { 
        isAvailable: true, 
        isVerified: true, 
        isOnline: true,
        currentOrder: null // Must not have active order
      };

      // Find the best rider using scoring algorithm
      const availableRider = await findBestRider(Rider, query, pickupLocation, deliveryLocation);

      if (!availableRider) {
        logger.warn(`No available riders for order ${orderId}. Will retry in 30 seconds.`);
        setTimeout(async () => {
          const { publishToQueue } = require('../publisher');
          await publishToQueue(QUEUE_NAMES.RIDER_ASSIGN, data);
        }, 30000);
        return;
      }

      // Assign rider to order
      await Order.findByIdAndUpdate(orderId, {
        rider: availableRider._id,
      });

      // Mark rider as busy
      await Rider.findByIdAndUpdate(availableRider._id, {
        isAvailable: false,
        isOnline: true,
        currentOrder: orderId,
      });

      // Notify rider of new assignment
      io.to(`rider:${availableRider.userId._id}`).emit(SOCKET_EVENTS.RIDER_NEW_ASSIGNMENT, {
        orderId,
        restaurantId,
        pickupLocation,
        deliveryLocation,
      });

      // Sound alert for rider
      io.to(`rider:${availableRider.userId._id}`).emit(SOCKET_EVENTS.SOUND_ALERT, {
        type: 'delivery-accepted',
      });

      logger.info(
        `Rider ${availableRider.userId?.email} assigned to order ${orderId} | ` +
        `Rating: ${availableRider.rating?.average?.toFixed(1) || 'N/A'} | ` +
        `Total deliveries: ${availableRider.totalDeliveries}`
      );
    } catch (error) {
      logger.error(`Rider assignment failed for order ${orderId}:`, error.message);
    }
  });
};

module.exports = startRiderWorker;