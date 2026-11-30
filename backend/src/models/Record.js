import mongoose from 'mongoose';
import { EXPENSE_CATEGORIES, REGIONS } from '../constants/codes.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false },
);

const placeLinkSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 50 },
    url: { type: String, default: null },
  },
  { _id: false },
);

const expenseSchema = new mongoose.Schema(
  {
    category: { type: String, enum: Object.keys(EXPENSE_CATEGORIES) },
    amount: { type: Number, min: 0 },
  },
  { _id: false },
);

const recordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    placeId: { type: String, default: null },
    placeName: { type: String, required: true, minlength: 2, maxlength: 50 },
    region: { type: String, required: true, enum: Object.keys(REGIONS) },
    title: { type: String, default: '', maxlength: 50 },
    visitedAt: { type: Date, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, default: '', maxlength: 3000 },
    images: {
      type: [imageSchema],
      default: [],
      validate: [(v) => v.length <= 20, 'images 20개 이하'],
    },
    restaurants: {
      type: [placeLinkSchema],
      default: [],
      validate: [(v) => v.length <= 5, 'restaurants 5개 이하'],
    },
    stays: {
      type: [placeLinkSchema],
      default: [],
      validate: [(v) => v.length <= 3, 'stays 3개 이하'],
    },
    isPublic: { type: Boolean, required: true, default: false },
    isHiddenByAdmin: { type: Boolean, required: true, default: false },
    expenses: { type: [expenseSchema], default: [] },
  },
  { collection: 'records', timestamps: true },
);

recordSchema.index({ userId: 1, visitedAt: -1 });
recordSchema.index({ placeId: 1, isPublic: 1, createdAt: -1 });
recordSchema.index({ isPublic: 1, isHiddenByAdmin: 1, region: 1, createdAt: -1 });

export const Record = mongoose.model('Record', recordSchema);
