FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src ./src
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/src ./src
COPY --from=build /app/dist ./dist
USER node
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["node", "src/server.ts"]
