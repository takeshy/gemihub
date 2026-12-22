FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-noto-cjk \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY town/package.json ./town/
RUN npm ci --ignore-scripts
COPY . .
RUN printf '%s\n' '{"version":1,"shops":[]}' > town/site/shops.json && npm run build:all
USER node
ENV NODE_ENV=production PORT=3000 CHROMIUM=/usr/bin/chromium TOWN_ENABLED=true TOWN_SAMPLES=true
EXPOSE 3000
CMD ["node", "--env-file-if-exists=.env", "--import", "tsx", "server/index.ts"]
