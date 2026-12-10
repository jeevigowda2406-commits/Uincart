import mongoose from 'mongoose';
import { env } from '../config/env.js';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    image: {
      type: String,
      default: '/images/product-image-placeholder.svg',
    },
    stockQuantity: {
      type: Number,
      required: true,
      min: [0, 'Stock quantity cannot be negative'],
      default: 0,
    },
    reservedQuantity: {
      type: Number,
      required: true,
      min: [0, 'Reserved quantity cannot be negative'],
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.index({ name: 'text', description: 'text' });

productSchema.virtual('availableQuantity').get(function getAvailableQuantity() {
  return Math.max(0, (this.stockQuantity ?? 0) - (this.reservedQuantity ?? 0));
});

productSchema.virtual('stockStatus').get(function getStockStatus() {
  const available = Math.max(0, (this.stockQuantity ?? 0) - (this.reservedQuantity ?? 0));
  if (available <= 0) return 'Out of Stock';
  if (available <= env.lowStockThreshold) return 'Low Stock';
  return 'In Stock';
});

export const Product = mongoose.model('Product', productSchema);
