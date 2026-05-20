FROM node:18-alpine AS deps
WORKDIR /app
COPY package.json .
RUN npm install --omit=dev

FROM node:18-alpine
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3003
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD wget -qO- http://localhost:3003/health || exit 1
CMD ["node", "index.js"]
