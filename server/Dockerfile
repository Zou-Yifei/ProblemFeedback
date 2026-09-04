FROM node:20 AS builder
WORKDIR /app
COPY server/package*.json ./
RUN npm config set registry https://registry.npmmirror.com && npm ci
COPY tsconfig.base.json /tsconfig.base.json
COPY server/ ./
RUN npx prisma generate
RUN npx tsc

FROM node:20
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./
COPY server/docker-entrypoint.sh /docker-entrypoint.sh
COPY server/seed.js ./seed.js
# 防御 CRLF：即便宿主机 git 把脚本转成 CRLF，也在镜像内剥掉 \r，避免 shebang 变成 #!/bin/sh\r
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh
RUN mkdir -p /app/uploads
ENV PORT=3002
ENV DATABASE_URL="postgresql://pfuser:pfpassword@postgres:5432/problemfeedback"
ENV JWT_SECRET="problem-feedback-prod-key"
ENV SMTP_HOST="host.docker.internal"
ENV SMTP_PORT="6000"
ENV MAIL_DOMAIN="acae.com"
ENV NODE_ENV=production
EXPOSE 3002
ENTRYPOINT ["/docker-entrypoint.sh"]
