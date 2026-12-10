import mongoose from 'mongoose';
import { z } from 'zod';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { saveUploadedImage } from '../services/uploadService.js';

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required.').max(60),
  description: z.string().trim().max(240).optional().default(''),
});

export async function listAdminCategories(_req, res, next) {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ name: 1 }).lean(),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    ]);
    const countMap = new Map(counts.map((entry) => [entry._id.toString(), entry.count]));
    return res.json({
      success: true,
      categories: categories.map((category) => ({
        ...category,
        productCount: countMap.get(category._id.toString()) || 0,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, description } = req.validatedBody;
    const image = await saveUploadedImage(req.file);
    const category = await Category.create({ name, description, ...(image && { image }) });
    return res.status(201).json({ success: true, category });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: 'Category name already exists.' });
    }
    next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const { name, description } = req.validatedBody;
    if (!(await Category.exists({ _id: id }))) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    const image = await saveUploadedImage(req.file);
    const category = await Category.findByIdAndUpdate(
      id,
      { name, description, ...(image && { image }) },
      { new: true, runValidators: true }
    );
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    return res.json({ success: true, category });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: 'Category name already exists.' });
    }
    next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    if (await Product.exists({ category: id })) {
      return res.status(409).json({
        success: false,
        message: 'Reassign all products to another category before deleting this category.',
      });
    }

    await category.deleteOne();
    return res.json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
}
