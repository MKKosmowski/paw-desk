FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production

# Najpierw tylko package*.json, żeby warstwa z zależnościami była w cache.
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Katalog na obrazy z uploadu (w compose podpinany jako wolumen).
RUN mkdir -p uploads && chown node:node uploads
USER node

CMD ["node", "server.js"]
