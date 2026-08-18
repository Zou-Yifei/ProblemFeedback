# ProblemFeedback Nginx 部署方案

## 一、服务器环境要求

| 项目 | 最低要求 |
|------|---------|
| OS | Ubuntu 20.04+ / CentOS 7+ |
| Node.js | 18.x+ |
| Nginx | 1.18+ |
| 内存 | 1GB+ |
| 磁盘 | 10GB+（含上传文件存储） |

## 二、安装依赖

```bash
# Node.js (推荐用 nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# Nginx
# Ubuntu
sudo apt update && sudo apt install -y nginx

# CentOS
sudo yum install -y nginx

# PM2 (Node 进程管理)
npm install -g pm2
```

## 三、项目部署

### 3.1 上传代码

```bash
# 方式一：git clone
cd /opt
git clone <你的仓库地址> ProblemFeedback
cd ProblemFeedback

# 方式二：scp 上传
# 本地执行：
# scp -r ./ProblemFeedback user@server:/opt/
```

### 3.2 安装依赖 & 构建

```bash
cd /opt/ProblemFeedback

# 安装根依赖
npm install

# 安装 server 依赖
cd server && npm install && cd ..

# 安装 client 依赖
cd client && npm install && cd ..

# 生成 Prisma Client
cd server && npx prisma generate && cd ..

# 构建前端
cd client && npm run build && cd ..
# 产物在 /opt/ProblemFeedback/client/dist/

# 构建后端
cd server && npx tsc && cd ..
# 产物在 /opt/ProblemFeedback/server/dist/
```

### 3.3 配置环境变量

```bash
# 创建生产环境配置
cat > /opt/ProblemFeedback/server/.env << 'EOF'
DATABASE_URL="file:./prod.db"
PORT=3001
JWT_SECRET="替换为一个强随机字符串-至少32位"
EOF

# 初始化数据库
cd /opt/ProblemFeedback/server
npx prisma db push

# 创建上传目录
mkdir -p /opt/ProblemFeedback/server/uploads
chmod 755 /opt/ProblemFeedback/server/uploads
```

### 3.4 使用 PM2 启动后端

```bash
cd /opt/ProblemFeedback/server

# 启动服务
pm2 start dist/index.js --name problem-feedback

# 查看状态
pm2 status

# 查看日志
pm2 logs problem-feedback

# 设置开机自启
pm2 startup
pm2 save
```

## 四、Nginx 配置

### 4.1 创建配置文件

```bash
sudo vim /etc/nginx/sites-available/problem-feedback
```

写入以下内容：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或 IP

    # 前端静态文件
    root /opt/ProblemFeedback/client/dist;
    index index.html;

    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript image/svg+xml;
    gzip_min_length 1000;
    gzip_comp_level 6;

    # API 请求代理到后端
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 文件上传大小限制（与后端 multer 10MB 一致）
        client_max_body_size 10m;

        # 超时设置
        proxy_connect_timeout 60s;
        proxy_read_timeout 60s;
        proxy_send_timeout 60s;
    }

    # SPA 路由：所有非文件请求回退到 index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态资源缓存（Vite 构建的文件名含 hash）
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # 禁止访问隐藏文件
    location ~ /\. {
        deny all;
    }
}
```

### 4.2 启用配置

```bash
# 创建软链接
sudo ln -s /etc/nginx/sites-available/problem-feedback /etc/nginx/sites-enabled/

# 删除默认站点（可选）
sudo rm -f /etc/nginx/sites-enabled/default

# 测试配置
sudo nginx -t

# 重载 Nginx
sudo systemctl reload nginx
sudo systemctl enable nginx
```

### 4.3 HTTPS 配置（推荐）

```bash
# 安装 certbot
sudo apt install -y certbot python3-certbot-nginx

# 自动获取证书并配置
sudo certbot --nginx -d your-domain.com

# 自动续期（certbot 已自动配置定时任务）
sudo certbot renew --dry-run
```

## 五、验证部署

```bash
# 检查后端健康
curl http://localhost:3001/api/health
# 期望返回: {"status":"ok"}

# 检查 Nginx 代理
curl http://localhost/api/health
# 期望返回: {"status":"ok"}

# 浏览器访问
# http://your-domain.com
```

## 六、日常运维

### 更新部署

```bash
cd /opt/ProblemFeedback

# 拉取最新代码
git pull origin master

# 重新构建前端
cd client && npm install && npm run build && cd ..

# 重新构建后端
cd server && npm install && npx prisma generate && npx tsc && cd ..

# 重启后端
pm2 restart problem-feedback

# Nginx 无需重启（静态文件直接读取磁盘）
```

### 数据库备份

```bash
# SQLite 备份（建议加入 crontab）
cp /opt/ProblemFeedback/server/prisma/prod.db /backup/prod-$(date +%Y%m%d).db

# 设置定时备份（每天凌晨 3 点）
crontab -e
# 添加:
# 0 3 * * * cp /opt/ProblemFeedback/server/prisma/prod.db /backup/prod-$(date +\%Y\%m\%d).db
```

### 上传文件备份

```bash
# 备份上传目录
tar czf /backup/uploads-$(date +%Y%m%d).tar.gz /opt/ProblemFeedback/server/uploads/
```

### 常用命令

```bash
# 查看后端日志
pm2 logs problem-feedback

# 查看 Nginx 日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# 重启 Nginx
sudo systemctl reload nginx

# 重启后端
pm2 restart problem-feedback
```

## 七、目录结构总览

```
/opt/ProblemFeedback/
├── client/
│   └── dist/              # 前端构建产物（Nginx 直接服务）
├── server/
│   ├── dist/              # 后端编译产物（PM2 运行）
│   ├── prisma/
│   │   └── prod.db        # SQLite 数据库
│   ├── uploads/           # 用户上传文件
│   └── .env               # 生产环境变量
└── package.json
```

## 八、请求流转

```
浏览器 → Nginx(:80/:443)
         ├── /api/*     → proxy_pass → Node(:3001) → Express + Prisma + SQLite
         ├── /assets/*  → 静态文件（带 1 年缓存）
         └── /*         → client/dist/index.html（SPA 路由）
```