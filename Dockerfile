FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ENV DB_PATH=/tmp/habitgarden-test.db
RUN npm test

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY package.json server.js app.js database.js ./
RUN mkdir -p /app/data && chown -R node:node /app
ENV DB_PATH=/app/data/habits.db PORT=3000
USER node
EXPOSE 3000
HEALTHCHECK --interval=20s --timeout=3s CMD node -e "fetch("http://127.0.0.1:3000/health").then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npm", "start"]
