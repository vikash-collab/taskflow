### Multi-stage Dockerfile to build frontend and run backend serving static files

FROM node:18-bullseye-slim AS build
WORKDIR /app

# Install global deps
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ build-essential ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy project files
COPY package.json package-lock.json* ./
COPY frontend ./frontend
COPY backend ./backend
COPY scripts ./scripts

# Build frontend
WORKDIR /app/frontend
RUN npm ci --silent
RUN npm run build --silent

# Copy dist into backend/public
WORKDIR /app
RUN node scripts/copy-dist.js

FROM node:18-bullseye-slim AS run
WORKDIR /app

# Copy backend from build stage
COPY --from=build /app/backend ./backend

WORKDIR /app/backend
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl libssl-dev ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && npm ci --production --silent

ENV NODE_ENV=production
EXPOSE 8080

CMD ["node", "src/index.js"]
