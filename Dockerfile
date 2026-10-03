FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package*.json ./
COPY backend/package*.json backend/
COPY frontend/package*.json frontend/
RUN npm ci && npm ci --prefix backend && npm ci --prefix frontend

COPY . .
RUN npm run build && npm prune --omit=dev --prefix backend

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0
COPY --from=build /app/node_modules node_modules/
COPY --from=build /app/frontend/dist frontend/dist/
COPY --from=build /app/backend/node_modules backend/node_modules/
COPY --from=build /app/backend/dist backend/dist/
COPY backend/src/db/migrations backend/dist/backend/src/db/migrations/

WORKDIR /app/backend
RUN mkdir uploads && chown node:node uploads
USER node
EXPOSE 4000
CMD ["sh", "-c", "node dist/backend/src/db/migrate.js && exec node dist/backend/src/index.js"]
