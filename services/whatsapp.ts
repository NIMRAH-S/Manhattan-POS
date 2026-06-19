
/**
 * Mock function for WhatsApp messaging.
 * In a real production environment, this would call the WhatsApp Business API 
 * or a service like Twilio.
 */
export const sendThankYou = async (phone: string, orderId: string, total: number): Promise<void> => {
  console.log(`[WhatsApp API Simulation] Sending message to: ${phone}`);
  console.log(`Message: "Thank you for your order from Manhattan Fast Food! Order #${orderId} for Rs. ${total.toFixed(0)} is being prepared."`);
  
  // Simulate network latency
  return new Promise(resolve => setTimeout(resolve, 800));
};
