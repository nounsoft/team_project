import { Router } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/signature', requireAuth(), async (req, res) => {
  const timestamp = Math.round(Date.now() / 1000);
  const params = {
    timestamp,
    folder: 'travel-guide/records',
    allowed_formats: 'jpg,png,webp',
  };
  // API_SECRET은 응답에 넣지 않음
  const signature = cloudinary.utils.api_sign_request(
    params,
    process.env.CLOUDINARY_API_SECRET,
  );

  res.json({
    data: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      timestamp,
      signature,
      folder: params.folder,
      allowedFormats: params.allowed_formats,
    },
  });
});

export default router;
