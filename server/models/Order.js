const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: String,
    sku: String,
    quantity: Number,
    unitPrice: Number,
    lineTotal: Number,
    taxRate: Number,
    taxAmount: Number,
    selectedOptions: [
      {
        optionName: String,
        chosenLabel: String,
        priceAddon: { type: Number, default: 0 },
      },
    ],
  },
  { _id: false }
);

const orderNoteSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: String,
    authorRole: String,
    text: { type: String, required: true },
    isInternal: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: [orderItemSchema],

    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    totalTax: { type: Number, default: 0, required: true },
    totalAmount: { type: Number, required: true },

    shippingAddress: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      pincode: String,
    },

    status: {
      type: String,
      enum: [
        'pending',
        'approved',
        'processing',
        'dispatched',
        'delivered',
        'cancelled',
      ],
      default: 'pending',
    },

    paymentMethod: {
      type: String,
      enum: ['upi', 'bank_transfer', 'razorpay'],
      default: 'bank_transfer',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'verified', 'failed'],
      default: 'pending',
    },
    paymentDetails: { type: String },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },

    // Admin fields
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
    cancellationReason: { type: String },

    // Dispatch
    dispatchDetails: {
      carrier: String,
      trackingNumber: String,
      dispatchedAt: Date,
      deliveredAt: Date,
      notes: String,
    },

    notes: [orderNoteSchema],
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ orderNumber: 1 });

module.exports = mongoose.model('Order', orderSchema);
