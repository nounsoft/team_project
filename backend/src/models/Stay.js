import mongoose from 'mongoose';
import { SOURCES, STAY_TYPES } from '../constants/codes.js';

const staySchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, required: true, enum: Object.keys(STAY_TYPES) },
    image: { type: String, default: null },
    images: { type: [String], default: [] },
    isHidden: { type: Boolean, required: true, default: false },
    tel: { type: String, default: null },
    priceMin: { type: Number, default: null },
    priceMax: { type: Number, default: null },
    address: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    source: { type: String, required: true, enum: Object.keys(SOURCES) },
  },
  { collection: 'stays', timestamps: true },
);

export const Stay = mongoose.model('Stay', staySchema);
