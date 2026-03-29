const cron = require('node-cron');
const User = require('../models/User');
const Order = require('../models/Order');
const SiteConfig = require('../models/SiteConfig');
const { notifyCustomerUpgrade } = require('../services/notification.service');
const Notification = require('../models/Notification');

/**
 * Automated customer type upgrade check
 * Runs daily at 2:00 AM
 * 
 * Logic:
 * - Calculate total purchases in last 365 days for each customer
 * - If total exceeds threshold for next type, create an upgrade notification ticket
 * - Does NOT auto-upgrade — just creates a ticket for admin review
 */
const startCustomerUpgradeCron = () => {
  // Run every day at 2:00 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('🔄 Running customer upgrade check...');

    try {
      const config = await SiteConfig.getConfig();
      const thresholds = config.upgradeThresholds;
      const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);

      // Get all customers
      const customers = await User.find({ role: 'customer', isActive: true });

      for (const customer of customers) {
        // Calculate purchases in last 365 days
        const yearlyOrders = await Order.aggregate([
          {
            $match: {
              user: customer._id,
              status: { $nin: ['cancelled'] },
              createdAt: { $gte: oneYearAgo },
            },
          },
          { $group: { _id: null, total: { $sum: '$totalAmount' } } },
        ]);

        const yearlyTotal = yearlyOrders[0]?.total || 0;

        // Update totalPurchases field
        customer.totalPurchases = yearlyTotal;
        await customer.save({ validateBeforeSave: false });

        // Check if upgrade suggestion is warranted
        let suggestedType = null;

        if (customer.customerType === 1 && yearlyTotal >= thresholds.type2) {
          suggestedType = 2;
        } else if (customer.customerType === 2 && yearlyTotal >= thresholds.type3) {
          suggestedType = 3;
        }

        if (suggestedType) {
          // Check if we already have an unresolved notification for this user
          const existing = await Notification.findOne({
            type: 'customer_upgrade',
            relatedUser: customer._id,
            isResolved: false,
          });

          if (!existing) {
            await notifyCustomerUpgrade(
              customer,
              customer.customerType,
              suggestedType,
              yearlyTotal
            );
            console.log(
              `📋 Upgrade ticket created: ${customer.name} → Type ${suggestedType}`
            );
          }
        }
      }

      console.log('✅ Customer upgrade check complete');
    } catch (error) {
      console.error('❌ Customer upgrade cron error:', error.message);
    }
  });

  console.log('⏰ Customer upgrade cron scheduled (daily at 2:00 AM)');
};

module.exports = { startCustomerUpgradeCron };
