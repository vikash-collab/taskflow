### Multi-stage Dockerfile to build frontend and run backend serving static files

FROM node:18-alpine AS build
WORKDIR /app

# Install global deps
RUN apk add --no-cache python3 make g++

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

FROM node:18-alpine AS run
WORKDIR /app

# Copy backend from build stage
COPY --from=build /app/backend ./backend

WORKDIR /app/backend
RUN npm ci --production --silent

ENV NODE_ENV=production
EXPOSE 5000

CMD ["node", "src/index.js"]
