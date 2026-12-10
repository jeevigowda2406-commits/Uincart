import mongoose from 'mongoose';
import { z } from 'zod';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { saveUploadedImage } from '../services/uploadService.js';

const objectId = z.string().refine((value) => mongoose.isValidObjectId(value), {
  message: 'A valid category is required.',
});

const productFields = {
  name: z.string().trim().min(1, 'Product name is required.').max(120),
  description: z.string().trim().max(1000).optional().default(''),
  category: objectId,
  price: z.coerce.number().finite().min(0, 'Price cannot be negative.'),
  isFeatured: z.preprocess(
    (value) => (value === 'true' ? true : value === 'false' ? false : value),
    z.boolean().default(false)
  ),
};

export const createProductSchema = z.object({
  ...productFields,
});

export const updateProductSchema = z.object({
  ...productFields,
});

export const updateStockSchema = z.object({
  stockQuantity: z.coerce.number().int().min(0, 'Stock cannot be negative.'),
});

export const updateProductStatusSchema = z.object({
  isActive: z.boolean(),
});

export async function listAdminProducts(_req, res, next) {
  try {
    const products = await Product.find()
      .populate('category', 'name')
      .sort({ updatedAt: -1 });
    return res.json({ success: true, products });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const { name, description, category, price, isFeatured } = req.validatedBody;
    if (!(await Category.exists({ _id: category }))) {
      return res.status(400).json({ success: false, message: 'Category not found.' });
    }

    const image = await saveUploadedImage(req.file);
    const product = await Product.create({
      name,
      description,
      category,
      price,
      isFeatured,
      ...(image && { image }),
    });
    await product.populate('category', 'name');
    return res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
    const { name, description, category, price, isFeatured } = req.validatedBody;
    if (!(await Category.exists({ _id: category }))) {
      return res.status(400).json({ success: false, message: 'Category not found.' });
    }

    if (!(await Product.exists({ _id: id }))) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const image = await saveUploadedImage(req.file);
    const product = await Product.findByIdAndUpdate(
      id,
      {
        name,
        description,
        category,
        price,
        isFeatured,
        ...(image && { image }),
      },
      { new: true, runValidators: true }
    ).populate('category', 'name');

    return res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
}

export async function updateProductStock(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        $expr: { $lte: ['$reservedQuantity', req.validatedBody.stockQuantity] },
      },
      { $set: { stockQuantity: req.validatedBody.stockQuantity } },
      { new: true, runValidators: true }
    );
    if (!product) {
      const existing = await Product.findById(id).select('reservedQuantity');
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      return res.status(400).json({
        success: false,
        message: `Stock cannot be lower than ${existing.reservedQuantity} reserved items.`,
      });
    }

    await product.populate('category', 'name');
    return res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
}

export async function updateProductStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { isActive: req.validatedBody.isActive },
      { new: true, runValidators: true }
    ).populate('category', 'name');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
}
