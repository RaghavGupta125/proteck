const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'customer_upgrade',
        'low_stock',
        'new_order',
        'payment_pending',
        'payment_verified',
        'order_cancelled',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String },
    relatedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    relatedOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    relatedProduct: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    isRead: { type: Boolean, default: false },
    isResolved: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
