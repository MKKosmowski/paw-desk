# Etap 1: budowanie aplikacji Angular.
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etap 2: nginx serwuje gotowe pliki i przekazuje /api do backendu.
FROM nginx:alpine
COPY --from=build /app/dist/project/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
