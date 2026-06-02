import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const removeImageFromCloudinary = async (imageUrl) => {
  if (!imageUrl) return;
  try {
    const regex = /\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z]+$/;
    const match = imageUrl.match(regex);
    if (match && match[1]) {
      const publicId = match[1];
      console.log(`Suppression Cloudinary ID : ${publicId}`);
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error('Erreur suppression Cloudinary :', error);
  }
};

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'pc-store-products',
    allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
  },
});

export const upload = multer({ storage });
