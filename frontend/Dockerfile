FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

USER node
EXPOSE 8000
CMD ["npm", "run", "preview"]
