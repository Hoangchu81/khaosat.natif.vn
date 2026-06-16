// Sao chép file này thành ecosystem.config.js và điền giá trị thật (KHÔNG commit file thật).
module.exports = {
  apps: [
    {
      name: 'khaosat-api',
      cwd: '/var/www/khaosat/apps/api',
      script: 'dist/apps/api/src/main.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        APP_PORT: '5020',
        DATABASE_URL: 'postgresql://USER:PASSWORD@localhost:5433/khaosat_natif',
        JWT_SECRET: 'CHANGE_ME',
        JWT_REFRESH_SECRET: 'CHANGE_ME',
        FRONTEND_URL: 'https://khaosat.natif.vn',
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_PORT: '587',
        SMTP_USER: 'your@email',
        SMTP_PASS: 'CHANGE_ME',
        SMTP_FROM: 'your@email',
        SMTP_SECURE: 'false',
        UPLOAD_DIR: '/var/www/khaosat/uploads',
      },
    },
    {
      name: 'khaosat-web',
      cwd: '/var/www/khaosat/apps/web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start --port 5010',
      instances: 1,
      env: { NODE_ENV: 'production', NEXT_PUBLIC_API_URL: '/api' },
    },
  ],
};
