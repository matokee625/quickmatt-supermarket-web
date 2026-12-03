import { MPESA_PAYBILL, MPESA_ACCOUNT_NUMBER } from '@/data/branches';

export const OWNER_WHATSAPP_NUMBER = '254799014136';
export const OWNER_PHONE_DISPLAY = '+254 799 014 136';

/**
 * Formats an order into a pre-filled WhatsApp URL for instant dispatch to the store owner.
 */
export function buildOrderWhatsAppUrl(order) {
  if (!order) return `https://wa.me/${OWNER_WHATSAPP_NUMBER}`;

  const itemLines = (order.items || [])
    .map((item) => `- ${item.quantity}x ${item.name} (KSh ${Number(item.price * item.quantity).toLocaleString()})`)
    .join('\n');

  const addressText =
    order.fulfillmentMode === 'pickup'
      ? `Store Pickup: ${order.branch?.name || 'QUICKMATT SUPERMARKET'}`
      : `Delivery: ${order.deliveryAddress?.street || ''}${
          order.deliveryAddress?.building ? `, ${order.deliveryAddress.building}` : ''
        } (${order.branch?.name || 'Nairobi'})`;

  const paymentText =
    order.payment?.method === 'cod'
      ? 'Pay on Delivery (Cash / M-Pesa to Rider)'
      : `M-Pesa Paybill ${MPESA_PAYBILL} | Acc ${MPESA_ACCOUNT_NUMBER}${
          order.payment?.mpesaReceipt ? ` | Ref: ${order.payment.mpesaReceipt}` : ''
        }`;

  const lines = [
    `*NEW QUICKMATT SUPERMARKET ORDER*`,
    `Order ID: *${order.id || order.orderId}*`,
    `Customer: ${order.deliveryAddress?.fullName || 'Customer'} (${order.deliveryAddress?.phone || ''})`,
    addressText,
    order.deliveryAddress?.deliveryNotes ? `Notes: ${order.deliveryAddress.deliveryNotes}` : null,
    ``,
    `*Items:*`,
    itemLines,
    ``,
    `Total: *KSh ${Number(order.total || 0).toLocaleString()}*`,
    `Payment: ${paymentText}`,
  ].filter((line) => line !== null);

  return `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

