import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';

export async function listCategories(_req, res, next) {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    const counts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(cat._id.toString()) || 0,
    }));

    return res.json({
      success: true,
      categories: enriched,
    });
  } catch (error) {
    next(error);
  }
}
