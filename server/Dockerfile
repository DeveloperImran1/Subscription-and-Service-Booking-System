FROM node:22-alpine

WORKDIR /app

# Install OpenSSL and libc dependencies for Prisma on Alpine
RUN apk add --no-cache openssl libc6-compat

COPY package*.json ./
COPY tsconfig.json ./
COPY prisma.config.ts ./
COPY prisma ./prisma/

# Set dummy DATABASE_URL for build-time prisma generation
ENV DATABASE_URL="postgresql://postgres:password123@db:5432/subscription_booking_db"

RUN npm install

COPY . .

RUN npx prisma generate --schema=./prisma/schema

EXPOSE 5000 5555

CMD ["sh", "-c", "npx prisma db push --schema=./prisma/schema && npx ts-node ./prisma/seed.ts && npm run dev"]
