# Deployment Guide — Khảo sát NATIF 2027

## Infrastructure

**Server:** Ubuntu 22.04 LTS on VPS
- **Domains:** khaosat.natif.vn
- **SSL:** Let's Encrypt (auto-renew)
- **Reverse Proxy:** Nginx
- **Process Manager:** PM2
- **Database:** PostgreSQL 16 (separate VM recommended)

## Local Development (Docker Compose)

### Setup

```bash
# Clone repo
git clone https://github.com/your-org/khaosat-natif.git
cd khaosat-natif

# Create .env
cp .env.example .env
# Edit .env with dev values

# Start all services
docker-compose up -d

# Wait for DB, then run migration
docker-compose exec api npx prisma migrate deploy

# Check health
curl http://localhost:3000  # Web
curl http://localhost:3001/api/health  # API
open http://localhost:8025  # MailHog (email UI)
```

### Ports

- **3000**: Next.js web
- **3001**: NestJS API
- **5432**: PostgreSQL
- **1025**: MailHog SMTP
- **8025**: MailHog Web UI

### Stop Services

```bash
docker-compose down   # Stop all
docker-compose down -v  # Stop + remove volumes (reset DB)
```

## Production Deployment (VPS)

### 1. Server Preparation

```bash
# SSH into server
ssh root@your-server-ip

# Update system
apt update && apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
apt install -y nodejs npm git build-essential

# Install pnpm
npm install -g pnpm

# Install PM2 globally
npm install -g pm2

# Install Nginx
apt install -y nginx

# Create khaosat user
useradd -m -s /bin/bash khaosat
usermod -aG sudo khaosat

# Create directories
mkdir -p /var/www/khaosat/uploads
mkdir -p /var/log/pm2
mkdir -p /var/log/khaosat
mkdir -p /etc/khaosat
chown -R khaosat:khaosat /var/www/khaosat /var/log/pm2 /var/log/khaosat
```

### 2. Clone Repository

```bash
# As khaosat user
sudo -u khaosat git clone https://github.com/your-org/khaosat-natif.git /var/www/khaosat
cd /var/www/khaosat
```

### 3. Build

```bash
# Install dependencies
pnpm install --frozen-lockfile

# Generate Prisma client
pnpm --filter @khaosat/api exec prisma generate

# Build both apps
pnpm --filter @khaosat/api build
pnpm --filter @khaosat/web build
```

### 4. Environment Setup

```bash
# Create .env file
sudo cat > /etc/khaosat/.env << 'ENV'
NODE_ENV=production
DATABASE_URL="postgresql://khaosat:your-secure-password@localhost:5432/khaosat_natif"
JWT_SECRET="your-random-secret-key"
JWT_REFRESH_SECRET="your-refresh-secret-key"
SMTP_HOST="your-smtp-host"
SMTP_PORT="587"
SMTP_USER="your-email@example.com"
SMTP_PASS="your-email-password"
SMTP_FROM="noreply@khaosat.natif.vn"
NEXT_PUBLIC_API_URL="https://khaosat.natif.vn/api"
ENV

# Make readable only by khaosat
sudo chmod 600 /etc/khaosat/.env
sudo chown khaosat:khaosat /etc/khaosat/.env
```

### 5. Database

```bash
# Install PostgreSQL (if on same server)
apt install -y postgresql postgresql-contrib

# Create database + user
sudo -u postgres psql << 'SQL'
CREATE DATABASE khaosat_natif;
CREATE USER khaosat WITH PASSWORD 'your-secure-password';
GRANT ALL PRIVILEGES ON DATABASE khaosat_natif TO khaosat;
SQL

# Run migrations
cd /var/www/khaosat
npx prisma migrate deploy
npx prisma db seed  # Seed catalogs
```

### 6. PM2 Setup

```bash
# Copy ecosystem config
sudo cp ecosystem.config.js /var/www/khaosat/

# Start services
cd /var/www/khaosat
pm2 start ecosystem.config.js --env production

# Save PM2 state (auto-restart on reboot)
pm2 save
pm2 startup systemd -u khaosat --hp /home/khaosat

# Verify
pm2 status
pm2 logs khaosat-api
pm2 logs khaosat-web
```

### 7. Nginx Setup

```bash
# Copy config
sudo cp nginx.conf /etc/nginx/sites-available/khaosat.natif.vn

# Enable site
sudo ln -s /etc/nginx/sites-available/khaosat.natif.vn /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx

# Check status
sudo systemctl status nginx
```

### 8. SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --webroot -w /var/www/khaosat -d khaosat.natif.vn

# Auto-renew (already in certbot crontab)
sudo systemctl status certbot.timer
```

### 9. Systemd Service (Optional, if not using PM2 directly)

```bash
# Copy service file
sudo cp khaosat.service /etc/systemd/system/

# Enable + start
sudo systemctl enable khaosat
sudo systemctl start khaosat
sudo systemctl status khaosat
```

## Monitoring & Maintenance

### Check Services

```bash
# PM2
pm2 status
pm2 logs khaosat-api --lines 50
pm2 logs khaosat-web --lines 50

# Nginx
sudo systemctl status nginx
sudo tail -f /var/log/nginx/khaosat.access.log
sudo tail -f /var/log/nginx/khaosat.error.log

# Database
psql -U khaosat -d khaosat_natif -c "SELECT version();"
```

### Backup Database

```bash
# Daily backup (cron)
0 2 * * * pg_dump -U khaosat khaosat_natif | gzip > /backups/khaosat-$(date +\%Y\%m\%d).sql.gz

# Restore from backup
gunzip -c /backups/khaosat-20260616.sql.gz | psql -U khaosat -d khaosat_natif
```

### Update Deployment

```bash
# Pull latest
cd /var/www/khaosat
git pull origin main

# Install new deps
pnpm install --frozen-lockfile

# Build
pnpm --filter @khaosat/api build
pnpm --filter @khaosat/web build

# Migrate DB (if needed)
npx prisma migrate deploy

# Reload PM2
pm2 reload ecosystem.config.js
```

## Troubleshooting

**API not responding:**
```bash
pm2 logs khaosat-api
# Check DATABASE_URL, PORT 3001 open, Prisma migrations done
```

**Web showing 502 Bad Gateway:**
```bash
pm2 logs khaosat-web
sudo tail -f /var/log/nginx/khaosat.error.log
# Check NEXT_PUBLIC_API_URL, reverse proxy config
```

**SSL certificate expired:**
```bash
sudo certbot renew --dry-run
sudo certbot renew
```

**Database connection error:**
```bash
psql -U khaosat -h localhost -d khaosat_natif
# Check password, permissions, PostgreSQL running
```

## Security Checklist

- [ ] Change default passwords (khaosat, DB user)
- [ ] Configure firewall (ufw): allow 22, 80, 443
- [ ] SSH key-based auth only (disable password)
- [ ] Nginx security headers (HSTS, CSP)
- [ ] Rate-limit on /auth/login via Nginx
- [ ] Regular backups (daily, tested restore)
- [ ] Log rotation (logrotate for Nginx, PM2)
- [ ] Monitor disk space, memory, CPU
- [ ] Keep Node.js, npm, OS patches updated

## Scaling (Future)

- **Load balancer**: HAProxy or AWS ALB in front of multiple API instances
- **Database**: separate RDS instance or managed PostgreSQL service
- **File storage**: S3-compatible MinIO instead of disk upload
- **Caching**: Redis for sessions + API response caching
- **CDN**: CloudFront or Cloudflare for static assets
- **Monitoring**: Prometheus + Grafana, DataDog, or New Relic

## Support

Contact: operations@natif.vn
