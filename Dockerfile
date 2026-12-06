FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY server.js ./
COPY lib ./lib
COPY provider ./provider
COPY public ./public
EXPOSE 8080
CMD ["npm", "start"]
