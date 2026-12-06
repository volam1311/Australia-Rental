# Express API image. Secrets (server/.env) and TLS certs (key.pem, cert.pem)
# are NOT baked in: docker-compose.yml supplies them at runtime.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# argon2 ships prebuilt linux musl binaries, so no build toolchain is needed.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

USER node
EXPOSE 3000

# Self-signed HTTPS cert, so skip verification for this local check.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "require('https').get({host:'localhost',port:3000,path:'/rentals/states',rejectUnauthorized:false},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

CMD ["node", "app.js"]
