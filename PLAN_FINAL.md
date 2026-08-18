# 问题反馈系统 — 最终开发计划

## 一、项目概述

一个供员工登记/报告问题的 Web 应用，支持中英文双语，包含问题提交、列表查看、任务管理功能，支持附件上传。

## 二、技术选型

| 层级 | 技术 | 来源 | 理由 |
|------|------|------|------|
| 前端框架 | React 18 + TypeScript | 共用 | 组件化、类型安全 |
| 构建工具 | Vite | 共用 | 构建快、HMR 快 |
| 后端框架 | Express.js + TypeScript | 共用 | 前后端统一语言，部署简单 |
| 数据库 | SQLite（开发）/ MySQL（生产） | Plan2 | 开发轻量，生产可切换 |
| ORM | Prisma | Plan2 | 类型安全，迁移方便，支持多数据库 |
| 文件上传 | Multer | Plan2 | Express 生态成熟中间件 |
| UI 样式 | **Ant Design** | **Plan1** | 企业级组件库，表格/表单/弹窗/分页开箱即用 |
| 多语言 | **react-i18next** | **Plan1** | 中英文双语支持成熟方案 |
| 路由 | React Router | Plan2 | 单页应用导航 |

## 三、系统架构

```
┌──────────────────────┐       HTTP/REST API       ┌──────────────────┐       ┌──────────┐
│   前端 React (SPA)    │  ◄─────────────────────► │   后端 Express    │ ────► │  数据库   │
│                       │       JSON 数据交互       │   (API 服务)      │       │ SQLite/  │
│  Ant Design + i18next │                           │                  │       │ MySQL    │
└──────────────────────┘                           └──────────────────┘       └──────────┘
```

## 四、数据模型设计

### 表名：`issues`

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT | 自增主键 |
| `title` | TEXT NOT NULL | 问题标题（Plan1） |
| `description` | TEXT NOT NULL | 问题描述 |
| `category` | TEXT NOT NULL | 分类（Plan2 扩展：设备故障/安全隐患/环境卫生/软件bug/其他） |
| `applicant` | TEXT NOT NULL | 提交人姓名（Plan2） |
| `foundAt` | TEXT | 发现时间（Plan2 新增） |
| `location` | TEXT | 发现地点（Plan2 新增） |
| `status` | TEXT DEFAULT 'pending' | 状态（Plan2 三态：pending/processing/completed） |
| `assignee` | TEXT | 指派人（Plan2 新增） |
| `attachments` | TEXT | 附件路径 JSON 数组字符串（Plan2 新增） |
| `createdAt` | TEXT DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| `updatedAt` | TEXT DEFAULT CURRENT_TIMESTAMP | 更新时间（Plan2 新增） |

### TypeScript 接口定义

```typescript
interface Issue {
  id: number;
  title: string;              // 问题标题
  description: string;        // 问题描述
  category: 'equipment' | 'safety' | 'environment' | 'software' | 'other';
  applicant: string;          // 提交人
  foundAt?: string;           // 发现时间
  location?: string;          // 发现地点
  status: 'pending' | 'processing' | 'completed';
  assignee?: string;          // 指派人
  attachments: string[];      // 附件路径列表
  createdAt: string;
  updatedAt: string;
}
```

### 枚举值说明

**问题类别 (category)：**
| 值 | 显示名(中文) | 显示名(英文) |
|----|-------------|-------------|
| equipment | 设备故障 | Equipment Failure |
| safety | 安全隐患 | Safety Hazard |
| environment | 环境卫生 | Environment & Hygiene |
| software | 软件Bug | Software Bug |
| other | 其他 | Other |

**问题状态 (status)：**
| 值 | 显示名(中文) | 显示名(英文) |
|----|-------------|-------------|
| pending | 待处理 | Pending |
| processing | 处理中 | Processing |
| completed | 已完成 | Completed |

## 五、API 设计（完整 RESTful）

| 方法 | 路径 | 功能 | 说明 |
|------|------|------|------|
| POST | `/api/issues` | 创建问题 | 支持 multipart/form-data 文件上传 |
| GET | `/api/issues` | 获取问题列表 | 支持筛选 + 分页 |
| GET | `/api/issues/:id` | 获取问题详情 | - |
| PUT | `/api/issues/:id` | 更新问题 | 状态变更、指派等 |
| DELETE | `/api/issues/:id` | 删除问题 | 软删除或硬删除 |
| GET | `/api/uploads/:filename` | 获取上传文件 | 图片预览/文件下载 |

### GET /api/issues 查询参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `status` | string | - | 按状态筛选 |
| `category` | string | - | 按类别筛选 |
| `assignee` | string | - | 按指派人筛选 |
| `applicant` | string | - | 按申请人筛选 |
| `page` | number | 1 | 页码 |
| `pageSize` | number | 10 | 每页条数 |

### 返回格式示例

```json
{
  "data": [...],
  "pagination": {
    "total": 50,
    "page": 1,
    "pageSize": 10,
    "totalPages": 5
  }
}
```

## 六、页面设计

### 6.1 提出问题页 `/submit`
- **语言切换按钮**（右上角，Plan1）
- **表单字段**（使用 Ant Design Form 组件）：
  - 问题标题（Input）
  - 问题类别（Select 下拉选择）
  - 问题描述（TextArea 多行文本）
  - 发现时间（DatePicker 日期时间选择器）
  - 发现地点（Input）
  - 提交人姓名（Input）
  - 上传附件（Upload 组件，支持多文件、图片预览）
- **提交后**：成功提示 + 可跳转到问题列表

### 6.2 问题列表页 `/list`
- **语言切换按钮**（右上角）
- **筛选栏**（Ant Design Filter）：
  - 状态筛选
  - 类别筛选
- **数据表格**（Ant Design Table）：
  - 列：ID、标题、类别标签、提交人、发现时间、发现地点、状态标签、操作
  - 操作列：查看详情
- **分页**（Ant Design Pagination）

### 6.3 我的任务页 `/tasks`
- **语言切换按钮**（右上角）
- **统计卡片**（Ant Design Statistic/Card）：
  - 待处理数量
  - 处理中数量
  - 已完成数量
- **任务表格**：
  - 列：ID、标题、类别、申请人、发现时间、状态
  - 操作列：修改状态（待处理→处理中→已完成）
- **状态流转按钮**：每行显示可用的状态操作按钮

### 6.4 页面布局（Layout）
- 使用 Ant Design Layout 组件
- 左侧导航栏：提出问题 / 问题列表 / 我的任务
- 右上角：语言切换（中文/English）
- 底部：版权信息

## 七、国际化配置（Plan1 优势保留）

### 支持语言
- 🇨🇳 中文（默认）
- 🇺🇸 English

### 翻译文件结构
```
src/i18n/
├── index.ts         # i18n 初始化配置
├── zh.json          # 中文翻译
└── en.json          # 英文翻译
```

### 需要翻译的内容
- 导航菜单名称
- 表单字段标签
- 类别枚举显示名
- 状态枚举显示名
- 按钮/提示文字
- 表格列头
- 统计卡片标题
- 成功/错误提示消息

## 八、项目目录结构

```
questionfeedback/
├── package.json                 # 根：统一启动前后端
├── tsconfig.base.json           # 公共 TS 配置
│
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   └── schema.prisma        # Prisma 数据模型定义
│   ├── uploads/                 # 上传文件存储目录
│   └── src/
│       ├── index.ts             # Express 入口，启动端口
│       ├── db.ts                # Prisma 客户端初始化
│       ├── middleware/
│       │   └── upload.ts        # Multer 文件上传中间件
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
│       ├── App.tsx              # 路由配置
│       ├── i18n/
│       │   ├── index.ts         # i18n 初始化
│       │   ├── zh.json          # 中文翻译
│       │   └── en.json          # 英文翻译
│       ├── api/
│       │   └── request.ts       # Axios 封装
│       ├── components/
│       │   ├── Layout.tsx       # 页面布局 + 语言切换
│       │   └── StatusTag.tsx    # 状态标签组件
│       ├── pages/
│       │   ├── SubmitIssue.tsx  # 提出问题页面
│       │   ├── IssueList.tsx    # 问题列表页面
│       │   └── MyTasks.tsx      # 我的任务页面
│       └── types/
│           └── issue.ts         # Issue 类型定义
```

## 九、实施步骤（9 步）

| 步骤 | 内容 | 产出 | 工作量 |
|------|------|------|--------|
| Step 1 | **初始化项目结构** — 创建目录、package.json、安装依赖（React+Express+Prisma+AntD+i18n+Multer） | 可运行的空项目 | 0.5天 |
| Step 2 | **搭建后端基础** — Express 服务 + Prisma Schema + 数据库迁移 + SQLite 初始化 | API 骨架 + 数据库就绪 | 0.5天 |
| Step 3 | **实现后端 CRUD API** — 5 个接口 + Multer 文件上传 + 参数校验 | 完整的 REST 接口可用 | 1天 |
| Step 4 | **搭建前端骨架** — Vite + React Router + Ant Design Layout + i18n 配置 | 导航 + 三页面框架 + 语言切换 | 0.5天 |
| Step 5 | **实现「提出问题」页面** — Ant Design Form + Upload + 调用 API | 可正常提交带附件的问题 | 1天 |
| Step 6 | **实现「问题列表」页面** — Table + 筛选 + 分页 + 详情查看 | 问题列表完整展示 | 0.5天 |
| Step 7 | **实现「我的任务」页面** — 统计卡片 + 任务表格 + 状态变更 | 任务管理功能完成 | 1天 |
| Step 8 | **联调测试与优化** — 前后端打通、边界情况处理、UI 微调 | 整体功能稳定可用 | 0.5天 |
| Step 9 | **部署配置** — 构建脚本、PM2 配置、Nginx 配置、可选 Dockerfile | 生产环境可部署 | 0.5天 |

**总预估工作量：约 5-6 人天**

## 十、安全考虑

| 方面 | 措施 |
|------|------|
| 文件上传 | 限制文件类型和大小，防止恶意上传 |
| 路径遍历 | 文件下载接口校验 filename，防止 `../` 攻击 |
| 输入校验 | 所有字段后端做类型和长度校验 |
| 枚举约束 | category/status 字段只接受预设枚举值 |
| 管理权限 | /admin 或 /tasks 页面建议加简单鉴权（后续迭代） |

## 十一、部署方案

### 开发环境
```bash
# 启动后端
cd server && npm run dev     # http://localhost:3001

# 启动前端
cd client && npm run dev     # http://localhost:5173（代理到 3001）
```

### 生产环境
| 组件 | 方案 |
|------|------|
| 前端构建 | `npm run build` → 静态文件 |
| 静态托管 | Nginx 或 Express.static() |
| 后端进程 | PM2 管理 Node.js 进程 |
| 数据库 | SQLite（小规模）/ MySQL（大规模），Prisma 切换仅需改连接串 |
| 文件存储 | 本地 uploads 目录（需持久化）或对象存储 OSS/S3 |
| 反向代理 | Nginx 统一入口，转发 API 请求 |
| 容器化 | 可选 Docker Compose 一键部署 |

### Docker 部署（可选）
```dockerfile
# 多阶段构建
FROM node:18-alpine AS builder
WORKDIR /app
COPY . .
RUN npm ci && npm run build

FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/uploads ./uploads
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

## 十二、二期扩展方向（可选）

- [ ] 用户登录认证（JWT / 公司 SSO 对接）
- [ ] 权限管理（普通员工 / 管理员角色）
- [ ] 邮件/钉钉通知（问题提交时通知指派人）
- [ ] 数据导出（Excel 导出报表）
- [ ] 评论/回复功能（问题讨论区）
- [ ] 自定义分类管理（后台动态维护分类）
- [ ] 数据看板（可视化统计图表）