FROM node:20 AS builder
WORKDIR /app
COPY client/package*.json ./
RUN npm config set registry https://registry.npmmirror.com && npm ci
COPY tsconfig.base.json /tsconfig.base.json
COPY client/ ./
RUN npx vite build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
