import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import Order from '@/models/Order';
import { requireAdmin } from '@/lib/adminAuth';
import { MPESA_PAYBILL, MPESA_ACCOUNT_NUMBER } from '@/data/branches';
import { inMemoryOrders, serializeOrder } from '@/lib/orderStore';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    const conn = await connectToDatabase();

    if (id) {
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
    }

    // Listing all customer orders requires Admin authentication
    const authError = requireAdmin(request);
    if (authError) return authError;

    if (conn) {
      const orders = await Order.find({}).sort({ createdAt: -1 }).limit(200).lean();
      return NextResponse.json({
        success: true,
        source: 'mongodb',
        totalOrders: orders.length,
        orders: orders.map(serializeOrder),
      });
    }

    return NextResponse.json({
      success: true,
      source: 'memory',
      totalOrders: inMemoryOrders.length,
      orders: inMemoryOrders,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      id: providedId,
      items,
      branch,
      deliveryAddress,
      payment,
      subtotal,
      deliveryFee,
      discount,
      total,
      fulfillmentMode,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Order must contain at least 1 item' },
        { status: 400 }
      );
    }

    if (!deliveryAddress?.fullName || !deliveryAddress?.phone) {
      return NextResponse.json(
        { success: false, message: 'Customer full name and phone number are required' },
        { status: 400 }
      );
    }

    const method = payment?.method || 'paybill';
    if (method === 'paybill' && !payment?.mpesaReceipt?.trim()) {
      return NextResponse.json(
        { success: false, message: 'M-Pesa confirmation code is required for Paybill orders' },
        { status: 400 }
      );
    }

    const orderId = providedId || `QKM-${Math.floor(10000 + Math.random() * 90000)}`;
    const normalizedSubtotal = Number(subtotal) || 0;
    const normalizedDelivery = Number(deliveryFee) || 0;
    const normalizedDiscount = Number(discount) || 0;
    const normalizedTotal = Math.max(0, Number(total) || normalizedSubtotal + normalizedDelivery - normalizedDiscount);

    const paymentStatus =
      method === 'cod'
        ? 'Pay on Delivery'
        : payment?.status === 'Paid'
          ? 'Paid'
          : 'Pending Verification';

    const orderPayload = {
      orderId,
      customer: {
        fullName: deliveryAddress.fullName,
        phone: deliveryAddress.phone,
        email: deliveryAddress.email || '',
      },
      branch: branch || { id: 'kilimani', name: 'Quickmart Kilimani', phone: '+254 799 014 136' },
      fulfillmentMode: fulfillmentMode || 'delivery',
      deliveryAddress: {
        fullName: deliveryAddress.fullName,
        phone: deliveryAddress.phone,
        street: deliveryAddress.street || '',
        building: deliveryAddress.building || '',
        city: deliveryAddress.city || 'Nairobi',
        notes: deliveryAddress.deliveryNotes || '',
      },
      payment: {
        method,
        status: paymentStatus,
        mpesaReceipt: payment?.mpesaReceipt ? payment.mpesaReceipt.trim().toUpperCase() : '',
        paybillNumber: MPESA_PAYBILL,
        accountNumber: MPESA_ACCOUNT_NUMBER,
        phone: payment?.phone || deliveryAddress.phone,
      },
      items: items.map((it) => ({
        id: String(it.id),
        name: it.name,
        price: Number(it.price),
        quantity: Number(it.quantity),
        unit: it.unit || '',
        image: it.image || '',
      })),
      subtotal: normalizedSubtotal,
      deliveryFee: normalizedDelivery,
      discount: normalizedDiscount,
      total: normalizedTotal,
      earnedPoints: Math.floor(normalizedTotal / 100),
      status: 'received',
      statusText:
        method === 'cod'
          ? 'Order received — Pay on Delivery selected'
          : `Order received — M-Pesa Ref ${payment?.mpesaReceipt?.trim().toUpperCase() || ''} awaiting verification`,
      estimatedTime: '30 - 45 mins',
      rider: {
        name: 'REUBEN MATOKE',
        phone: '+254799014136',
        vehicle: 'Express Dispatch KME 789A',
      },
    };

    const conn = await connectToDatabase();
    if (conn) {
      const created = await Order.create(orderPayload);
      return NextResponse.json({
        success: true,
        source: 'mongodb',
        message: 'Order saved to database',
        order: serializeOrder(created),
      });
    }

    const memoryOrder = {
      ...orderPayload,
      id: orderId,
      createdAt: new Date().toISOString(),
    };
    inMemoryOrders.unshift(memoryOrder);

    return NextResponse.json({
      success: true,
      source: 'memory',
      message: 'Order recorded on server',
      order: memoryOrder,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}
