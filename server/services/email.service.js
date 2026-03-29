const nodemailer = require('nodemailer');

let transporter = null;

/**
 * Initialize email transporter
 */
const initEmailService = () => {
  try {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('✅ Email service initialized');
  } catch (error) {
    console.warn('⚠️ Email service not configured:', error.message);
  }
};

/**
 * Send an email
 */
const sendEmail = async ({ to, subject, html, text }) => {
  if (!transporter) {
    console.warn('⚠️ Email not sent (service not configured):', subject);
    return null;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
      text,
    });
    console.log('📧 Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('❌ Email send error:', error.message);
    return null;
  }
};

/**
 * Send order confirmation email to customer
 */
const sendOrderConfirmation = async (order, user) => {
  const itemsList = order.items
    .map((item) => `<li>${item.productName} × ${item.quantity} — ₹${item.lineTotal.toLocaleString('en-IN')}</li>`)
    .join('');

  return sendEmail({
    to: user.email,
    subject: `Order Placed: ${order.orderNumber} — WaterTreat`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">Order Confirmation</h2>
        <p>Dear ${user.name},</p>
        <p>Your order <strong>${order.orderNumber}</strong> has been placed successfully.</p>
        <h3>Order Items:</h3>
        <ul>${itemsList}</ul>
        <p><strong>Total: ₹${order.totalAmount.toLocaleString('en-IN')}</strong></p>
        <p>Our admin will review and approve your order shortly. You will receive another notification once approved.</p>
        <hr/>
        <p style="color: #666; font-size: 12px;">WaterTreat Industries — Industrial Water Treatment Solutions</p>
      </div>
    `,
  });
};

/**
 * Send order status update email
 */
const sendOrderStatusUpdate = async (order, user, newStatus) => {
  const statusMessages = {
    approved: 'Your order has been approved and is being processed.',
    processing: 'Your order is being prepared for dispatch.',
    dispatched: 'Your order has been dispatched.',
    delivered: 'Your order has been delivered.',
    cancelled: `Your order has been cancelled. Reason: ${order.cancellationReason || 'N/A'}`,
  };

  return sendEmail({
    to: user.email,
    subject: `Order ${order.orderNumber} — ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">Order Update</h2>
        <p>Dear ${user.name},</p>
        <p>${statusMessages[newStatus] || `Your order status is now: ${newStatus}`}</p>
        <p>Order: <strong>${order.orderNumber}</strong></p>
        <p>Total: <strong>₹${order.totalAmount.toLocaleString('en-IN')}</strong></p>
        <hr/>
        <p style="color: #666; font-size: 12px;">WaterTreat Industries</p>
      </div>
    `,
  });
};

module.exports = {
  initEmailService,
  sendEmail,
  sendOrderConfirmation,
  sendOrderStatusUpdate,
};
