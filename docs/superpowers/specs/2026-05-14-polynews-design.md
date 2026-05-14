# PolyNews 设计文档

## 概述

PolyNews 是一个轻量级新闻聚合项目，部署在 Cloudflare Worker 上。通过定时任务从多个数据源抓取新闻，存储到 D1 数据库，前端通过 API 获取数据展示。

## 技术栈

| 层级 | 技术 |
|------|------|
| 运行时 | Cloudflare Worker |
| 数据库 | Cloudflare D1 (SQLite) |
| 前端 | Vue 3 + TypeScript + TailwindCSS |
| 构建工具 | Vite |
| 配置格式 | wrangler.toml |

## 架构设计

采用**单 Worker 架构**：

```
┌─────────────────────────────────────────────┐
│              Cloudflare Worker               │
│  ┌─────────────┐    ┌─────────────────────┐ │
│  │ fetch handler│    │  scheduled handler  │ │
│  │  (API + SPA) │    │  (定时抓取新闻)     │ │
│  └──────┬──────┘    └──────────┬──────────┘ │
│         │                      │             │
│         └──────────┬───────────┘             │
│                    ▼                         │
│              ┌─────────┐                     │
│              │   D1    │                     │
│              └─────────┘                     │
│                    ▲                         │
│         ┌──────────┴───────────┐             │
│         │   Static Assets      │             │
│         │   (Vite SPA)         │             │
│         └──────────────────────┘             │
└─────────────────────────────────────────────┘
```

## 项目结构

```
polynews/
├── src/
│   ├── index.ts              # Worker 入口 (fetch + scheduled)
│   ├── types.ts              # TypeScript 类型定义
│   ├── db/
│   │   ├── schema.sql        # D1 数据库 Schema
│   │   └── queries.ts        # 数据库查询封装
│   ├── scrapers/
│   │   ├── index.ts          # 抓取器注册/管理
│   │   ├── base.ts           # 抓取器基类/接口
│   │   ├── rss.ts            # RSS 抓取器
│   │   └── api.ts            # API 抓取器
│   └── api/
│       ├── routes.ts         # API 路由定义
│       └── handlers.ts       # 请求处理函数
├── public/                   # Vite SPA 构建输出
│   ├── index.html
│   └── assets/
├── frontend/                 # Vite 前端源码
│   ├── src/
│   │   ├── main.ts
│   │   ├── App.vue
│   │   └── components/
│   └── vite.config.ts
├── wrangler.toml             # Cloudflare Worker 配置
├── package.json
└── tsconfig.json
```

## 数据库 Schema

```sql
-- 新闻文章表
CREATE TABLE articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,             -- 来源名称，如 "CNN", "BBC"
  title TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,         -- 去重用
  summary TEXT,
  published_at TEXT
);

-- 新闻分类表
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

-- 文章-分类关联表
CREATE TABLE article_categories (
  article_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  PRIMARY KEY (article_id, category_id),
  FOREIGN KEY (article_id) REFERENCES articles(id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 索引
CREATE INDEX idx_articles_published_at ON articles(published_at DESC);
CREATE INDEX idx_articles_source ON articles(source);
```

## API 设计

### 端点

```
GET /api/articles          # 获取文章列表（支持筛选）
GET /api/categories        # 获取所有分类
GET /api/sources           # 获取所有来源
```

### 查询参数

```
GET /api/articles?source=CNN&category=tech&q=keyword&from=2026-05-01&to=2026-05-14
```

| 参数 | 说明 |
|------|------|
| `source` | 按来源筛选 |
| `category` | 按分类筛选 |
| `q` | 关键词搜索（标题和摘要） |
| `from` | 起始时间 |
| `to` | 结束时间 |

### 响应格式

```json
{
  "articles": [
    {
      "id": 1,
      "source": "CNN",
      "title": "Breaking News...",
      "url": "https://cnn.com/article/...",
      "summary": "Article summary...",
      "published_at": "2026-05-14T10:30:00Z",
      "categories": ["tech", "world"]
    }
  ]
}
```

### 行为说明

- 点击新闻直接跳转到 `url`（外部网站）
- 不需要分页，返回所有匹配结果
- 按 `published_at DESC` 排序

## 抓取器设计

### 接口定义

```typescript
interface ScraperResult {
  source: string;
  title: string;
  url: string;
  summary?: string;
  published_at?: string;
  categories?: string[];
}

interface Scraper {
  name: string;
  scrape(): Promise<ScraperResult[]>;
}
```

### 抓取器类型

| 类型 | 实现方式 | 适用场景 |
|------|----------|----------|
| RSS | 解析 XML feed | 大多数新闻网站 |
| API | 调用 REST API | NewsAPI、Google News 等 |
| Scraper | 解析 HTML | 无 RSS/API 的网站 |

### 抓取流程

1. 定时任务触发（每 15 分钟）
2. 并行执行所有启用的抓取器
3. 合并结果，去重（基于 url）
4. 批量插入 D1 数据库
5. 自动分类（基于关键词或 API 返回）

## Worker 入口

```typescript
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    
    if (url.pathname.startsWith('/api/')) {
      return handleAPI(request, env);
    }
    
    return env.ASSETS.fetch(request);
  },

  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(fetchAndStoreNews(env));
  }
};
```

## wrangler.toml 配置

```toml
name = "polynews"
main = "src/index.ts"
compatibility_date = "2026-05-14"
compatibility_flags = ["nodejs_compat"]

[assets]
directory = "./public"
binding = "ASSETS"

[triggers]
crons = ["*/15 * * * *"]  # 每 15 分钟

[[d1_databases]]
binding = "DB"
database_name = "polynews-db"
database_id = "<your-database-id>"
```

## 前端设计

- **框架**: Vue 3 + Composition API
- **样式**: TailwindCSS
- **构建**: Vite
- **输出目录**: `public/`

### 主要组件

- `ArticleList` - 新闻列表展示
- `FilterBar` - 筛选栏（来源、分类、关键词）
- `CategoryTag` - 分类标签

## 开发流程

1. 初始化项目：`npm create cloudflare@latest`
2. 创建 D1 数据库：`wrangler d1 create polynews-db`
3. 执行 schema.sql 创建表
4. 开发抓取器
5. 开发 API
6. 开发前端
7. 本地测试：`wrangler dev`
8. 部署：`wrangler deploy`

## 验证方式

1. 本地运行 `wrangler dev --test-scheduled` 测试定时任务
2. 访问 `http://localhost:8787/api/articles` 验证 API
3. 访问 `http://localhost:8787` 验证前端
4. 部署后通过 Cloudflare Dashboard 查看 Cron 执行记录
