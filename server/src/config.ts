export const config = {
  port: process.env.PORT || 3001,
  jwtSecret: process.env.JWT_SECRET || 'famlink-secret-key-2024',
  jwtExpiresIn: '7d',
  dbPath: process.env.DB_PATH || './data/famlink.db',
  busLocationUpdateInterval: 30000
};
