# Deployment Guide for Render

This guide walks you through deploying the PulseChat application to Render.

## Prerequisites

- A GitHub account
- A Render account (free tier available at [render.com](https://render.com))
- Git installed locally

## Step 1: Push to GitHub

1. Ensure all your changes are committed:
```bash
git add .
git commit -m "Initial commit: Production-ready chat app"
```

2. Create a new repository on GitHub

3. Add the remote and push:
```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy on Render

### Option A: Blueprint Deploy (Recommended)

1. Log in to your [Render Dashboard](https://dashboard.render.com)
2. Click **"New"** → **"Blueprint"**
3. Connect your GitHub repository
4. Render will automatically detect the [`render.yaml`](render.yaml:1) configuration
5. Review the service configuration:
   - Service name: `chat-app`
   - Environment: `Node`
   - Build command: Automatic (builds both client and server)
   - Start command: `cd server && npm start`
   - Plan: Starter (required for persistent disk)
6. Click **"Apply"** to create the service
7. Wait for the build and deployment to complete (5-10 minutes)

### Option B: Manual Deploy

1. Go to Render Dashboard → **"New"** → **"Web Service"**
2. Connect your GitHub repository
3. Configure the service:

**Basic Configuration:**
- **Name**: `chat-app`
- **Region**: Choose closest to your users
- **Branch**: `main`
- **Runtime**: `Node`
- **Build Command**: `cd server && npm ci && cd ../client && npm ci && npm run build`
- **Start Command**: `cd server && npm start`

**Environment Variables:**
- `NODE_VERSION`: `22.22.0`
- `NODE_ENV`: `production`
- `TRUST_PROXY`: `true`
- `DATA_DIR`: `/var/data`
- `SESSION_SECRET`: (Click "Generate Value")

**Persistent Disk:**
- Click **"Add Disk"**
- **Name**: `chat-data`
- **Mount Path**: `/var/data`
- **Size**: `1 GB`

**Health Check:**
- **Path**: `/health`

4. Click **"Create Web Service"**

## Step 3: Verify Deployment

Once deployed, you'll receive a URL like `https://chat-app-xxxx.onrender.com`

### Check Health Status
```bash
curl https://your-app-url.onrender.com/health
```

Expected response:
```json
{
  "status": "ok",
  "env": "production",
  "users": 0,
  "messages": 0,
  "uptimeSeconds": 42,
  "timestamp": "2026-03-29T11:00:00.000Z"
}
```

### Check Readiness
```bash
curl https://your-app-url.onrender.com/ready
```

Expected response:
```json
{
  "status": "ready",
  "messageStorePath": "/var/data/messages.json",
  "writable": true,
  "timestamp": "2026-03-29T11:00:00.000Z"
}
```

## Step 4: Test the Application

1. Open your Render URL in a browser
2. Enter a username and join the chat
3. Open the same URL in an incognito/private window with a different username
4. Send messages between the two sessions
5. Refresh one browser to test reconnection with session persistence
6. Check that message history is preserved

## Configuration Options

### Environment Variables

You can customize these in the Render dashboard under **Environment**:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `4000` | Server port (auto-set by Render) |
| `NODE_ENV` | `production` | Environment mode |
| `SESSION_SECRET` | (required) | Secret for signing session tokens |
| `TRUST_PROXY` | `true` | Trust Render's proxy |
| `DATA_DIR` | `/var/data` | Persistent storage location |
| `MESSAGE_HISTORY_LIMIT` | `50` | Max messages to keep |
| `MESSAGE_RATE_LIMIT_COUNT` | `8` | Max messages per window |
| `MESSAGE_RATE_LIMIT_WINDOW_MS` | `10000` | Rate limit window (ms) |
| `SESSION_TTL_MS` | `604800000` | Session lifetime (7 days) |

### Using a Custom Domain

1. In Render Dashboard, go to **Settings** → **Custom Domains**
2. Add your domain
3. Update your DNS provider with the provided CNAME records
4. Wait for SSL certificate generation (automatic)

### Separate Frontend Hosting

If you want to host the frontend separately (e.g., on Vercel or Netlify):

1. Remove `serveClient` logic or reconfigure
2. Set `CLIENT_URL` or `CLIENT_URLS` environment variable on Render
3. Deploy the [`client`](client:1) directory to your frontend hosting service
4. Set `VITE_SOCKET_URL` in your frontend environment to your Render backend URL

## Monitoring

### View Logs
In Render Dashboard:
- Go to your service → **Logs** tab
- View real-time structured JSON logs
- Filter by log type: `startup`, `http_request`, etc.

### Metrics
Render provides:
- CPU usage
- Memory usage
- Request rate
- Response times

Check these under the **Metrics** tab.

## Troubleshooting

### Build Failures

**Issue**: Build command fails
- Check that both [`server/package.json`](server/package.json:1) and [`client/package.json`](client/package.json:1) are present
- Verify Node version compatibility (using 22.22.0)
- Check build logs for specific error messages

### Database/Disk Issues

**Issue**: Messages not persisting
- Verify persistent disk is mounted at `/var/data`
- Check `/ready` endpoint - `writable` should be `true`
- Review logs for file system errors

### CORS Issues

**Issue**: Frontend can't connect to backend
- If serving from same origin: Should work automatically
- If separate origins: Set `CLIENT_URL` environment variable
- Check browser console for specific CORS errors

### Socket Connection Issues

**Issue**: WebSocket connection fails
- Render supports WebSocket on all plans
- Check that you're using `wss://` (not `ws://`) in production
- Verify firewall/proxy settings if connecting from corporate network

## Scaling

### Upgrade Plan
For higher traffic:
1. Upgrade from Starter to Standard plan
2. Enable autoscaling (Standard plan feature)
3. Monitor metrics to determine optimal instance count

### Database Migration
For production apps with high traffic:
1. Consider migrating from file-based storage to PostgreSQL or Redis
2. Update [`server/lib/config.js`](server/lib/config.js:1) and message persistence logic
3. Use Render's managed PostgreSQL or Redis add-ons

## Costs

**Free Tier:**
- Not suitable for this app (requires persistent disk)

**Starter Plan (~$7/month):**
- Includes 1GB persistent disk
- Suitable for small to medium traffic
- Automatic SSL
- Automatic deploys

**Standard Plan (~$25/month):**
- Autoscaling
- Higher resource limits
- Priority support

## Support

- [Render Documentation](https://render.com/docs)
- [Render Community](https://community.render.com)
- Project Issues: Create an issue in your GitHub repository

## Post-Deployment Checklist

- [ ] Health check endpoint returns `"ok"`
- [ ] Ready check shows `"writable": true`
- [ ] Can join chat with username
- [ ] Messages send and receive properly
- [ ] Multiple users can chat simultaneously
- [ ] Message history persists after refresh
- [ ] Session tokens work (auto-rejoin after refresh)
- [ ] Rate limiting prevents spam
- [ ] Logs are clean and structured
- [ ] Custom domain configured (optional)
- [ ] Monitoring alerts set up (optional)
