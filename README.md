# Chat App

Realtime chat app with:

- React + Vite frontend
- Express + Socket.IO backend
- Signed session tokens for lightweight auth
- Render-ready single-service deployment

## Local Development

### Server

```bash
cd server
npm install
npm run dev
```

### Client

```bash
cd client
npm install
npm run dev
```

The client uses [client/.env.development](c:/Users/dell/Desktop/chat%20app/client/.env.development) by default and connects to `http://localhost:4000`.

## Production Notes

- The server serves `client/dist` in production.
- Set `SESSION_SECRET` in production.
- If frontend and backend run on different origins, set `CLIENT_URL` or `CLIENT_URLS`.
- Message history is persisted to disk, so the deployment should use persistent storage.

## Render Deployment

This repo includes [render.yaml](c:/Users/dell/Desktop/chat%20app/render.yaml) for Render Blueprint deploys.

### What it does

- Creates one Node web service
- Builds both `server` and `client`
- Starts the Express server from `server`
- Uses `/health` as the health check
- Mounts a persistent disk at `/var/data`
- Generates `SESSION_SECRET` automatically
- Pins Node to `22.22.0`

### Deploy Steps

1. Push the repo to GitHub.
2. In Render, create a new Blueprint deploy from the repo.
3. Review the generated `chat-app` service.
4. Deploy it.
5. Open the generated Render URL and test chat join, reconnect, and message sending.

### Important Render Notes

- The Blueprint uses the `starter` plan because persistent disks are part of the app design.
- The app stores message history under `/var/data/messages.json`.
- If you later move persistence to Postgres or Redis, you can simplify the disk requirement.

## Verification

Server checks:

```bash
cd server
npm test
```

Client production build:

```bash
cd client
npm run build
```
