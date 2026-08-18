# ProblemFeedback Docker 部署

## 部署步骤（目标主机 10.35.0.65）

1. 将整个 deploy 目录拷贝到目标主机
2. 在目标主机上执行：

```bash
cd deploy
docker load -i problemfeedback-server.tar
docker load -i problemfeedback-client.tar
docker compose up -d
```

3. 验证：`curl http://localhost/pf/api/health`
4. 浏览器访问 `http://10.35.0.65/pf/`

## 账号

| 用户 | 密码 | 角色 |
|---|---|---|
| admin | admin123 | 管理员 |
| leader1 | leader123 | 组长 |
| emp1 | emp123 | 员工 |

## LDAP

已配置 LDAP 连接到 172.27.0.223:389，非 admin 账号自动走 LDAP 认证。
超时 8 秒，不可达时返回 401 不会崩溃。

## 管理命令

```bash
# 停止
docker compose down

# 重启
docker compose up -d

# 查看日志
docker compose logs -f server

# 清数据重来
docker compose down -v && docker compose up -d
```
