import mongoose from 'mongoose';
import { AGE_GROUPS, COMPANIONS, PURPOSES, REGIONS, SOURCES } from '../constants/codes.js';

const placeSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    summary: { type: String, required: true, maxlength: 60 },
    description: { type: String, required: true },
    region: { type: String, required: true, enum: Object.keys(REGIONS) },
    address: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    hours: { type: String, default: null },
    tel: { type: String, default: null },
    fee: { type: Number, default: null },
    image: { type: String, default: null },
    images: { type: [String], default: [] },
    isHidden: { type: Boolean, required: true, default: false },
    ages: {
      type: [{ type: String, enum: Object.keys(AGE_GROUPS) }],
      required: true,
      validate: [(v) => v.length >= 1, 'ages 1개 이상'],
    },
    purposes: {
      type: [{ type: String, enum: Object.keys(PURPOSES) }],
      required: true,
      validate: [(v) => v.length >= 1, 'purposes 1개 이상'],
    },
    companions: {
      type: [{ type: String, enum: Object.keys(COMPANIONS) }],
      required: true,
      validate: [(v) => v.length >= 1, 'companions 1개 이상'],
    },
    restaurantIds: { type: [String], default: [] },
    stayIds: { type: [String], default: [] },
    priceDate: { type: String, default: null },
    // 혼잡도 예측(schema v8). DB 스크립트가 채움
    crowd: { type: [{ _id: false, date: String, rate: Number }], default: [] },
    source: { type: String, required: true, enum: Object.keys(SOURCES) },
  },
  { collection: 'places', timestamps: true },
);

export const Place = mongoose.model('Place', placeSchema);
