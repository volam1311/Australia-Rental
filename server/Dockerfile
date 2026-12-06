# Express API image. Secrets (server/.env) and TLS certs (key.pem, cert.pem)
# are NOT baked in: docker-compose.yml supplies them at runtime.
# Debian (glibc), not Alpine: onnxruntime-node's linux/arm64 binding is linked
# against glibc and fails on musl with "ld-linux-aarch64.so.1: No such file".
FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production
# Default Transformers cache lives in node_modules, which `USER node` cannot write.
ENV TRANSFORMERS_CACHE=/home/node/.cache/transformers

# libgomp1 is the OpenMP runtime onnxruntime loads; it is not in the slim image.
# argon2 and onnxruntime both ship glibc prebuilds, so no compiler is needed.
RUN apt-get update \
  && apt-get install -y --no-install-recommends libgomp1 \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /home/node/.cache/transformers \
  && chown -R node:node /home/node/.cache

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

USER node
EXPOSE 3000

# Self-signed HTTPS cert, so skip verification for this local check.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "require('https').get({host:'localhost',port:3000,path:'/rentals/states',rejectUnauthorized:false},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

CMD ["node", "app.js"]
