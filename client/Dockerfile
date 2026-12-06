# Stage 1: build the Vite/React SPA.
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Baked into the bundle at build time. Only public values belong here, never secrets.
ARG VITE_API_URL=https://localhost:3000
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

# Stage 2: serve the static build with nginx.
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
