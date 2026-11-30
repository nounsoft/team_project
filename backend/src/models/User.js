import mongoose from 'mongoose';
import { AGE_GROUPS, ROLES } from '../constants/codes.js';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, maxlength: 100 },
    passwordHash: { type: String, required: true, select: false },
    nickname: { type: String, required: true, minlength: 2, maxlength: 20 },
    ageGroup: { type: String, required: true, enum: Object.keys(AGE_GROUPS) },
    agreedAt: { type: Date, required: true },
    role: { type: String, required: true, enum: Object.keys(ROLES), default: 'user' },
    isBlocked: { type: Boolean, required: true, default: false },
    // 찜한 여행지 id, 최근이 끝(schema v8)
    wishPlaceIds: { type: [String], default: [] },
  },
  { collection: 'users', timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });

export const User = mongoose.model('User', userSchema);
