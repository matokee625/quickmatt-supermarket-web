import mongoose from 'mongoose';

const OrderItemSchema = new mongoose.Schema({
  id: { type: String },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true },
  unit: { type: String },
  image: { type: String },
});

const OrderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    userId: { type: String },
    customer: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String },
    },
    branch: {
      id: { type: String, default: 'kilimani' },
      name: { type: String, default: 'Quickmart Kilimani' },
      phone: { type: String },
    },
    fulfillmentMode: { type: String, enum: ['delivery', 'pickup'], default: 'delivery' },
    deliveryAddress: {
      fullName: String,
      phone: String,
      street: String,
      building: String,
      city: { type: String, default: 'Nairobi' },
      notes: String,
    },
    items: [OrderItemSchema],
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    earnedPoints: { type: Number, default: 0 },
    payment: {
      method: { type: String, enum: ['mpesa', 'paybill', 'card', 'cod', 'cash'], default: 'paybill' },
      status: {
        type: String,
        enum: ['Pending', 'Pending Verification', 'Paid', 'Pay on Delivery', 'Failed'],
        default: 'Pending Verification',
      },
      mpesaReceipt: { type: String },
      paybillNumber: { type: String, default: '400200' },
      accountNumber: { type: String, default: '1115252' },
      phone: { type: String },
    },
    rider: {
      name: { type: String, default: 'REUBEN MATOKE' },
      phone: { type: String, default: '+254799014136' },
      vehicle: { type: String, default: 'Express Dispatch KME 789A' },
    },
    status: {
      type: String,
      enum: ['received', 'packing', 'out_for_delivery', 'ready_for_pickup', 'delivered', 'cancelled'],
      default: 'received',
    },
    statusText: { type: String, default: 'Order received and confirmed' },
    estimatedTime: { type: String, default: '30 - 45 mins' },
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);

