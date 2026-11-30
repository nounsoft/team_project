import mongoose from 'mongoose';
import { LINK_TARGETS } from '../constants/codes.js';

const blogLinkSchema = new mongoose.Schema(
  {
    targetType: { type: String, required: true, enum: Object.keys(LINK_TARGETS) },
    targetId: { type: String, required: true },
    url: { type: String, required: true, maxlength: 500 },
    title: { type: String, required: true, minlength: 1, maxlength: 100 },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'blogLinks', timestamps: true },
);

blogLinkSchema.index({ targetType: 1, targetId: 1, url: 1 }, { unique: true });

export const BlogLink = mongoose.model('BlogLink', blogLinkSchema);
