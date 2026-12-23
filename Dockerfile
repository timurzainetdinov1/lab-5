
FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY container.js server.js ./
COPY services ./services

EXPOSE 3000

CMD ["node", "server.js", "--host", "0.0.0.0"]
