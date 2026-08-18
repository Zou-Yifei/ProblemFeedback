# 问题反馈系统 — 开发计划

## 一、技术选型

| 项目 | 选择 | 理由 |
|------|------|------|
| 前端 | React + TypeScript + Vite | 组件化、类型安全、构建快 |
| 后端 | Node.js + Express + TypeScript | 前后端统一语言，部署简单 |
| 数据库 | SQLite（开发）/ MySQL（生产） | 开发轻量，生产可切换 |
| ORM | Prisma | 类型安全，迁移方便，支持多数据库 |
| 文件上传 | Multer | Express 生态成熟的文件上传中间件 |
| UI 样式 | CSS Modules | 轻量无依赖 |
| 路由 | React Router（前端） | 单页应用导航 |

## 二、系统架构

```
┌──────────────┐       HTTP/REST API       ┌──────────────┐       ┌──────────┐
│   前端 React  │  ◄──────────────────────► │  后端 Express │ ────► │  数据库   │
│   (SPA)      │       JSON 数据交互        │  (API 服务)   │       │ SQLite/  │
└──────────────┘                           └──────────────┘       │ MySQL    │
                                                                   └──────────┘
```

## 三、数据模型

```typescript
interface Issue {
  id: number;
  applicant: string;        // 申请人
  category: string;         // 问题类别（如：设备故障、安全隐患、环境卫生、其他）
  description: string;      // 问题描述
  foundAt: string;          // 发现时间
  location: string;         // 发现地点
  status: 'pending' | 'processing' | 'completed';  // 状态：待处理 / 处理中 / 已完成
  assignee: string;         // 指派人
  attachments: string[];    // 附件路径列表
  createdAt: Date;
  updatedAt: Date;
}
```

## 四、API 设计

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/issues` | 创建问题（支持文件上传 multipart/form-data） |
| GET | `/api/issues` | 获取问题列表（支持筛选、分页） |
| GET | `/api/issues/:id` | 获取问题详情 |
| PUT | `/api/issues/:id` | 更新问题（状态变更等） |
| DELETE | `/api/issues/:id` | 删除问题 |
| GET | `/api/uploads/:filename` | 获取上传的文件/图片 |

### 查询参数

- `status`：按状态筛选（pending / processing / completed）
- `category`：按问题类别筛选
- `assignee`：按指派人筛选
- `applicant`：按申请人筛选
- `page`：页码（默认 1）
- `pageSize`：每页条数（默认 10）

### 问题类别枚举

| 值 | 显示名 |
|----|--------|
| equipment | 设备故障 |
| safety | 安全隐患 |
| environment | 环境卫生 |
| other | 其他 |

## 五、页面功能

### 1. 提出问题

- 申请人（文本输入）
- 问题类别（下拉选择：设备故障 / 安全隐患 / 环境卫生 / 其他）
- 问题描述（多行文本）
- 发现时间（日期时间选择器）
- 发现地点（文本输入）
- 上传附件（支持图片和文件，多文件上传，可预览图片）
- 提交后调用 POST API，成功后跳转到问题列表

### 2. 问题列表

- 展示所有已提交的问题
- 筛选条件：状态、问题类别
- 排序：按发现时间、创建时间
- 分页加载
- 每条问题显示：申请人、问题类别标签、发现时间、发现地点、状态标签
- 点击可查看详情

### 3. 我的任务

- 筛选指派给当前用户的问题
- 支持修改问题状态（待处理 → 处理中 → 已完成）
- 任务统计卡片（各状态数量）
- 每条任务显示：申请人、问题类别、发现时间、发现地点、状态

## 六、开发步骤

| 步骤 | 内容 | 产出 |
|------|------|------|
| Step 1 | 初始化项目结构（前后端） | 可运行的空项目 |
| Step 2 | 搭建后端基础（Express + Prisma + 数据库） | API 骨架 + 数据库迁移 |
| Step 3 | 实现后端 CRUD API + 文件上传 | 完整的 REST 接口 |
| Step 4 | 搭建前端路由与页面骨架 | 导航 + 三个页面框架 |
| Step 5 | 实现「提出问题」页面 | 表单 + 文件上传 + 调用 API |
| Step 6 | 实现「问题列表」页面 | 列表 + 筛选 + 分页 |
| Step 7 | 实现「我的任务」页面 | 指派筛选 + 状态变更 + 统计 |
| Step 8 | 前后端联调与样式优化 | 整体功能打通 + UI 美化 |
| Step 9 | 部署配置 | 构建脚本 + 部署说明 |

## 七、项目目录结构

```
IssueFeedback/
├── client/                      # 前端
│   ├── src/
│   │   ├── components/          # 通用组件（导航栏、状态标签、类别标签等）
│   │   ├── pages/
│   │   │   ├── SubmitIssue/     # 提出问题
│   │   │   ├── IssueList/       # 问题列表
│   │   │   └── MyTasks/         # 我的任务
│   │   ├── api/                 # API 请求封装
│   │   ├── types/               # 类型定义
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── server/                      # 后端
│   ├── src/
│   │   ├── routes/              # 路由处理
│   │   ├── middleware/          # 中间件（文件上传等）
│   │   ├── prisma/              # 数据库 Schema & 迁移
│   │   ├── types/               # 类型定义
│   │   └── index.ts             # 入口文件
│   ├── uploads/                 # 上传文件存储目录
│   ├── package.json
│   └── tsconfig.json
└── plan.md                      # 本计划文件
```

## 八、部署方案

- 前端构建为静态文件，由后端 Express 托管（或独立部署到 Nginx）
- 后端 Node.js 服务使用 PM2 进程管理
- 数据库：开发环境 SQLite，生产环境切换 MySQL（Prisma 仅需修改配置）
- 上传文件目录需配置持久化存储
- 可选：添加 Dockerfile 支持 Docker 部署