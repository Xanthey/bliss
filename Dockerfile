FROM node:18-alpine

WORKDIR /app

# Install dependencies first (cached layer — only rebuilds when package.json changes)
COPY package*.json ./
RUN npm install --production

# Copy application files
COPY index.html ./
COPY styles.css ./
COPY app.js ./
COPY backend/ ./backend/

# Create only the fixed named mount points.
# STORAGE_1..N are user-defined and mapped via docker-compose volumes at runtime.
RUN mkdir -p /data/home /data/documents /data/downloads /data/config

EXPOSE 8008

CMD ["node", "backend/server.js"]
