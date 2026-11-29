FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
COPY src ./src
EXPOSE 5002
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node src/server.js"]
