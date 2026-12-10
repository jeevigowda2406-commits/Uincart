import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Product } from '../models/Product.js';

export async function listProducts(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      availability = 'all',
      featured = '',
      sort = 'newest',
      page = '1',
      limit = '12',
    } = req.query;

    const filter = { isActive: true };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    if (category && mongoose.isValidObjectId(category)) {
      filter.category = category;
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (availability === 'in-stock') {
      filter.$expr = { $gt: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, 0] };
    } else if (availability === 'low-stock') {
      filter.$expr = {
        $and: [
          { $gt: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, 0] },
          { $lte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, env.lowStockThreshold] },
        ],
      };
    } else if (availability === 'out-of-stock') {
      filter.$expr = { $lte: [{ $subtract: ['$stockQuantity', '$reservedQuantity'] }, 0] };
    }

    const sortSpec =
      sort === 'price-asc'
        ? { price: 1, createdAt: -1 }
        : sort === 'price-desc'
          ? { price: -1, createdAt: -1 }
          : { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name description')
        .sort(sortSpec)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await Product.findOne({ _id: id, isActive: true }).populate(
      'category',
      'name description'
    );

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const relatedProducts = await Product.find({
      _id: { $ne: product._id },
      category: product.category?._id || product.category,
      isActive: true,
    })
      .populate('category', 'name')
      .limit(4);

    return res.json({
      success: true,
      product,
      relatedProducts,
    });
  } catch (error) {
    next(error);
  }
}
