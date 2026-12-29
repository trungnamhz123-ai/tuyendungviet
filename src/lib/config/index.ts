export const APP_CONFIG = {
  API_BASE_URL: process.env.NEXT_PUBLIC_API_URL || '',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb+srv://trungnamhz123_db_user:vrJtn0giHk4mXyIM@demo.jn3zzhk.mongodb.net/tuyendung_db?retryWrites=true&w=majority&appName=demo',
  TIMEOUT: 15000,
  CLOUDINARY_UPLOAD_URL: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_URL || 'https://api.cloudinary.com/v1_1/demo/image/upload',
  STORAGE_KEYS: {
    ACCESS_TOKEN: 'app_access_token',
    REFRESH_TOKEN: 'app_refresh_token',
    USER_INFO: 'app_user_info',
  },
} as const;
