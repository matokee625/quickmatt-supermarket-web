'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const OrderContext = createContext();

const ORDERS_STORAGE_KEY = 'quickmatt_placed_orders_v3';
const LOYALTY_POINTS_KEY = 'quickmatt_loyalty_points';

export function OrderProvider({ children }) {
  const [orders, setOrders] = useState([]);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
        setOrders(storedOrders ? JSON.parse(storedOrders) : []);

        const storedPoints = localStorage.getItem(LOYALTY_POINTS_KEY);
        if (storedPoints !== null) {
          setLoyaltyPoints(Number(storedPoints));
        }
      } catch {
        setOrders([]);
      }
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (isHydrated && typeof window !== 'undefined') {
      try {
        localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
        localStorage.setItem(LOYALTY_POINTS_KEY, String(loyaltyPoints));
      } catch {
        // Silently fail
      }
    }
  }, [orders, loyaltyPoints, isHydrated]);

  const createOrder = useCallback(async (orderData) => {
    const fallbackId = `QKM-${Math.floor(10000 + Math.random() * 90000)}`;
    const localPayload = {
      id: fallbackId,
      createdAt: new Date().toISOString(),
      status: 'received',
      statusText:
        orderData.payment?.method === 'cod'
          ? 'Order received — Pay on Delivery selected'
          : `Order received — M-Pesa Ref ${orderData.payment?.mpesaReceipt || ''} awaiting verification`,
      estimatedTime: '30 - 45 mins',
      rider: {
        name: 'REUBEN MATOKE',
        phone: '+254799014136',
        vehicle: 'Express Dispatch KME 789A',
      },
      ...orderData,
    };

    let savedOrder = localPayload;

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localPayload),
      });
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        savedOrder = data.order;
      }
    } catch {
      // Keep local order if network is offline
    }

    setOrders((prev) => [savedOrder, ...prev.filter((o) => o.id !== savedOrder.id)]);

    if (orderData.earnedPoints) {
      setLoyaltyPoints((prev) => prev + orderData.earnedPoints);
    }
    if (orderData.redeemedPoints) {
      setLoyaltyPoints((prev) => Math.max(0, prev - orderData.redeemedPoints));
    }

    return savedOrder;
  }, []);

  const getOrderById = useCallback(
    (id) => {
      return orders.find((o) => o.id === id);
    },
    [orders]
  );

  const fetchOrderById = useCallback(async (id) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        setOrders((prev) => {
          const exists = prev.some((o) => o.id === data.order.id);
          return exists
            ? prev.map((o) => (o.id === data.order.id ? data.order : o))
            : [data.order, ...prev];
        });
        return data.order;
      }
    } catch {
      // Ignore network errors
    }
    return null;
  }, []);

  const fetchAdminOrders = useCallback(async (adminToken) => {
    if (!adminToken) return { orders: [], source: 'local' };
    try {
      const res = await fetch('/api/orders', {
        headers: { 'x-admin-token': adminToken },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const remoteOrders = data.orders || [];
        setOrders((prev) => {
          const byId = new Map(prev.map((o) => [o.id, o]));
          for (const ro of remoteOrders) {
            byId.set(ro.id, ro);
          }
          return Array.from(byId.values()).sort(
            (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
          );
        });
        return { orders: remoteOrders, source: data.source || 'memory' };
      }
    } catch {
      // Ignore network errors
    }
    return { orders: [], source: 'local' };
  }, []);

  const updateOrderStatus = useCallback(async (orderId, status, statusText, adminToken, paymentStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              ...(status ? { status } : {}),
              ...(statusText ? { statusText } : {}),
              ...(paymentStatus
                ? {
                    payment: {
                      ...o.payment,
                      status: paymentStatus,
                    },
                  }
                : {}),
            }
          : o
      )
    );

    if (adminToken) {
      try {
        await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-token': adminToken,
          },
          body: JSON.stringify({ status, statusText, paymentStatus }),
        });
      } catch {
        // Ignore network errors
      }
    }
  }, []);

  return (
    <OrderContext.Provider
      value={{
        orders,
        loyaltyPoints,
        createOrder,
        getOrderById,
        fetchOrderById,
        fetchAdminOrders,
        updateOrderStatus,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder() {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrder must be used within an OrderProvider');
  }
  return context;
}
