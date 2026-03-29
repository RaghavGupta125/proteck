let twilioClient = null;

/**
 * Initialize Twilio SMS client
 */
const initSmsService = () => {
  try {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN !== 'your_twilio_token') {
      const twilio = require('twilio');
      twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      console.log('✅ SMS service initialized');
    } else {
      console.warn('⚠️ SMS service not configured (using placeholder credentials)');
    }
  } catch (error) {
    console.warn('⚠️ SMS service not configured:', error.message);
  }
};

/**
 * Send an SMS
 */
const sendSms = async (to, body) => {
  if (!twilioClient) {
    console.warn('⚠️ SMS not sent (service not configured):', body);
    return null;
  }

  try {
    const message = await twilioClient.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
    });
    console.log('📱 SMS sent:', message.sid);
    return message;
  } catch (error) {
    console.error('❌ SMS send error:', error.message);
    return null;
  }
};

/**
 * Send order placed SMS to customer
 */
const sendOrderPlacedSms = async (phone, orderNumber, total) => {
  return sendSms(
    phone,
    `WaterTreat: Your order ${orderNumber} (₹${total.toLocaleString('en-IN')}) has been placed. Admin will review shortly.`
  );
};

/**
 * Send order status SMS
 */
const sendOrderStatusSms = async (phone, orderNumber, status) => {
  return sendSms(
    phone,
    `WaterTreat: Your order ${orderNumber} is now ${status}. Log in to your account for details.`
  );
};

module.exports = {
  initSmsService,
  sendSms,
  sendOrderPlacedSms,
  sendOrderStatusSms,
};
