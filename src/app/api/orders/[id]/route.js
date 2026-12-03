import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Order from '@/models/Order';
import { requireAdmin } from '@/lib/adminAuth';
import { inMemoryOrders, serializeOrder } from '@/lib/orderStore';

export async function GET(_request, { params }) {
  try {
    const { id } = params;
    const conn = await connectToDatabase();

    if (conn) {
      const order = await Order.findOne({ orderId: id }).lean();
      if (!order) {
        return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, source: 'mongodb', order: serializeOrder(order) });
    }

    const localOrder = inMemoryOrders.find((o) => o.id === id || o.orderId === id);
    if (!localOrder) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, source: 'memory', order: localOrder });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch order' },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const { id } = params;
    const updates = await request.json();
    const { status, statusText, paymentStatus } = updates;

    const conn = await connectToDatabase();
    if (conn) {
      const setFields = {};
      if (status) setFields.status = status;
      if (statusText) setFields.statusText = statusText;
      if (paymentStatus) setFields['payment.status'] = paymentStatus;

      const updated = await Order.findOneAndUpdate(
        { orderId: id },
        { $set: setFields },
        { new: true }
      ).lean();

      if (!updated) {
        return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true, source: 'mongodb', order: serializeOrder(updated) });
    }

    const idx = inMemoryOrders.findIndex((o) => o.id === id || o.orderId === id);
    if (idx === -1) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    const current = inMemoryOrders[idx];
    const updatedOrder = {
      ...current,
      ...(status ? { status } : {}),
      ...(statusText ? { statusText } : {}),
      ...(paymentStatus
        ? {
            payment: {
              ...current.payment,
              status: paymentStatus,
            },
          }
        : {}),
    };
    inMemoryOrders[idx] = updatedOrder;

    return NextResponse.json({ success: true, source: 'memory', order: updatedOrder });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update order' },
      { status: 500 }
    );
  }
}
