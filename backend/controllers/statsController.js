import { env } from '../config/env.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';

const ORDER_STATUSES = [
  'Placed',
  'Accepted',
  'Packing',
  'Ready',
  'Collected',
  'Cancelled',
  'Rejected',
];

function getSevenDayRange(now = new Date()) {
  const end = new Date(now);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - 6);
  return { start, end };
}

function createSalesSeries(rows, start) {
  const amountsByDate = new Map(rows.map((row) => [row.date, row.amount]));
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, amount: amountsByDate.get(key) || 0 };
  });
}

export async function getAdminStats(_req, res, next) {
  try {
    const now = new Date();
    const { start, end } = getSevenDayRange(now);
    const [orderAnalytics, totalStudents, activeStudents, totalProducts, lowStockAnalytics, recentOrders] = await Promise.all([
      Order.aggregate([
        {
          $facet: {
            statusCounts: [
              { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
            ],
            orderTotals: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                  needsAttention: {
                    $sum: {
                      $cond: [{ $in: ['$orderStatus', ['Placed', 'Accepted']] }, 1, 0],
                    },
                  },
                  readyForPickup: {
                    $sum: { $cond: [{ $eq: ['$orderStatus', 'Ready'] }, 1, 0] },
                  },
                  collectedOrders: {
                    $sum: { $cond: [{ $eq: ['$orderStatus', 'Collected'] }, 1, 0] },
                  },
                },
              },
            ],
            topProducts: [
              { $match: { orderStatus: { $nin: ['Cancelled', 'Rejected'] } } },
              { $unwind: '$items' },
              {
                $group: {
                  _id: '$items.name',
                  quantity: { $sum: '$items.quantity' },
                  orderIds: { $addToSet: '$_id' },
                },
              },
              {
                $project: {
                  _id: 0,
                  name: '$_id',
                  quantity: 1,
                  orderCount: { $size: '$orderIds' },
                },
              },
              { $sort: { quantity: -1, name: 1 } },
              { $limit: 5 },
            ],
            sales: [
              {
                $match: {
                  orderStatus: 'Collected',
                  updatedAt: { $gte: start, $lte: end },
                },
              },
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: '%Y-%m-%d',
                      date: '$updatedAt',
                      timezone: 'UTC',
                    },
                  },
                  amount: { $sum: '$totalAmount' },
                },
              },
              { $project: { _id: 0, date: '$_id', amount: 1 } },
              { $sort: { date: 1 } },
            ],
          },
        },
      ]),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', isActive: true }),
      Product.countDocuments({ isActive: true }),
      Product.aggregate([
        {
          $match: {
            isActive: true,
            $expr: {
              $lte: [
                { $subtract: ['$stockQuantity', '$reservedQuantity'] },
                env.lowStockThreshold,
              ],
            },
          },
        },
        {
          $facet: {
            products: [
              {
                $project: {
                  name: 1,
                  stockQuantity: 1,
                  reservedQuantity: 1,
                  availableQuantity: {
                    $max: [0, { $subtract: ['$stockQuantity', '$reservedQuantity'] }],
                  },
                },
              },
              { $sort: { availableQuantity: 1, name: 1 } },
              { $limit: 8 },
            ],
            count: [{ $count: 'total' }],
          },
        },
      ]),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('userId', 'name usn'),
    ]);

    const analytics = orderAnalytics[0] || {};
    const totals = analytics.orderTotals?.[0] || {};
    const statusCounts = new Map(
      (analytics.statusCounts || []).map(({ _id, count }) => [_id, count])
    );
    const ordersByStatus = ORDER_STATUSES.map((status) => ({
      status,
      count: statusCounts.get(status) || 0,
    }));
    const salesSummary = createSalesSeries(analytics.sales || [], start);
    const lowStockProducts = lowStockAnalytics[0]?.products || [];
    const lowStockItems = lowStockAnalytics[0]?.count?.[0]?.total || 0;

    return res.json({
      success: true,
      stats: {
        summary: {
          totalOrders: totals.totalOrders || 0,
          pendingOrders: statusCounts.get('Placed') || 0,
          packingOrders: statusCounts.get('Packing') || 0,
          needsAttention: totals.needsAttention || 0,
          readyForPickup: totals.readyForPickup || 0,
          collectedOrders: totals.collectedOrders || 0,
          totalStudents,
          activeStudents,
          totalProducts,
          lowStockItems,
        },
        ordersByStatus,
        mostOrderedProducts: analytics.topProducts || [],
        salesSummary,
        recentOrders,
        lowStockProducts,
        lowStockThreshold: env.lowStockThreshold,
      },
    });
  } catch (error) {
    next(error);
  }
}
