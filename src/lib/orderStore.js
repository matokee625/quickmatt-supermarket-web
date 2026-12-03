export const inMemoryOrders = global.__quickmattOrders || [];
if (!global.__quickmattOrders) {
  global.__quickmattOrders = inMemoryOrders;
}

export function serializeOrder(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    ...obj,
    id: obj.orderId || obj.id,
  };
}

