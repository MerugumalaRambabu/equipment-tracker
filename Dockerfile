FROM node:22-bookworm-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app/server
ENV NODE_ENV=production DB_PATH=/data/data.db
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY --from=client /app/client/dist /app/client/dist
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 4000
CMD ["node", "src/index.js"]
