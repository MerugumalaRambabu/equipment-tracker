export const config = {
  port: Number(process.env.PORT ?? 4000),
  dbPath: process.env.DB_PATH ?? 'data.db',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret',
  adminUser: process.env.ADMIN_USER ?? 'admin',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'admin123',
};

export const STATUSES = ['available', 'in_use', 'maintenance', 'retired'];
