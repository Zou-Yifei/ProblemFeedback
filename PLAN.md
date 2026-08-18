# 员工问题反馈系统 — 项目计划书

## 1. 项目概述

一个供员工登记/报告问题的 Web 应用，支持中英文双语，包含问题提交和管理查看功能。

## 2. 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | React 18 + TypeScript |
| 构建工具 | Vite |
| 后端框架 | Express.js + TypeScript |
| 数据库 | SQLite（通过 `better-sqlite3`） |
| 多语言 | react-i18next |
| 样式 | Ant Design |

## 3. 项目结构

```
questionfeedback/
├── package.json                 # 根：统一启动前后端
├── tsconfig.base.json           # 公共 TS 配置
│
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts             # Express 入口，启动 3001 端口
│       ├── db.ts                # SQLite 初始化 + 建表
│       └── routes/
│           └── issues.ts        # 问题 CRUD API
│
├── client/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts           # 代理 /api → localhost:3001
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx              # 路由：/ 和 /admin
│       ├── i18n/
│       │   ├── index.ts         # i18n 初始化
│       │   ├── zh.json          # 中文翻译
│       │   └── en.json          # 英文翻译
│       ├── components/
│       │   ├── IssueForm.tsx    # 提交问题的表单
│       │   ├── IssueList.tsx    # 后台问题列表
│       │   └── Layout.tsx       # 页面布局 + 语言切换
│       └── types/
│           └── issue.ts         # Issue 类型定义
```

## 4. 数据表设计

**表名：`issues`**

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT | 自增主键 |
| `title` | TEXT NOT NULL | 问题标题 |
| `description` | TEXT NOT NULL | 问题描述 |
| `category` | TEXT NOT NULL | 分类（bug/feature/other） |
| `submitter` | TEXT NOT NULL | 提交人姓名 |
| `status` | TEXT DEFAULT 'pending' | 状态（pending/resolved/closed） |
| `created_at` | TEXT DEFAULT CURRENT_TIMESTAMP | 创建时间 |

## 5. API 设计

| 方法 | 路径 | 功能 | 请求体 |
|------|------|------|--------|
| POST | `/api/issues` | 提交新问题 | `{ title, description, category, submitter }` |
| GET | `/api/issues` | 获取问题列表 | 查询参数：`?status=xxx` |

## 6. 页面设计

### 6.1 提交页 `/`
- 语言切换按钮（右上角）
- 表单字段：标题、描述（文本域）、分类（下拉选择）、提交人
- 提交成功弹出成功提示，自动清空表单

### 6.2 管理页 `/admin`
- 语言切换按钮（右上角）
- 表格展示所有已提交问题（ID、标题、分类、提交人、状态、时间）
- 每行可标记"已解决"或"关闭"

## 7. 实施步骤

1. **初始化项目** — 创建目录结构、初始化 `package.json`、安装依赖
2. **搭建后端** — Express 服务 + SQLite 数据库 + 路由 API
3. **搭建前端** — Vite + React + i18n + Ant Design
4. **实现提交表单** — `IssueForm` 组件，连接后端 API
5. **实现管理列表** — `IssueList` 组件，展示和管理问题
6. **联调测试** — 前后端打通，验证完整流程
