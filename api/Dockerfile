# Stage 1: install production dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

# Stage 2: runtime
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app

COPY src ./src
COPY scripts ./scripts
COPY docs ./docs
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./

RUN addgroup -S nodejs && adduser -S nodejs -G nodejs
USER nodejs
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://localhost:4000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
