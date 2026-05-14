# PolyNews - 轻量新闻聚合项目

## 项目概述

PolyNews 是一个部署在 Cloudflare Worker 上的轻量级新闻聚合系统。

**核心功能：**
- 通过定时任务（每 15 分钟）从多个数据源抓取新闻
- 存储到 Cloudflare D1 数据库
- 前端展示支持：时间线、按来源/主题分类、关键词搜索
- 点击新闻直接跳转到原始链接

## 技术栈

| 层级 | 技术 |
|------|------|
| 运行时 | Cloudflare Worker |
| 数据库 | Cloudflare D1 (SQLite) |
| 前端 | Vue 3 + TypeScript + TailwindCSS |
| 构建工具 | Vite |
| 配置格式 | wrangler.jsonc |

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
├── frontend/                 # Vite 前端源码
│   ├── src/
│   └── vite.config.ts
├── wrangler.jsonc            # Cloudflare Worker 配置
├── package.json
└── tsconfig.json
```

## 常用命令

```bash
# 本地开发
npx wrangler dev

# 本地测试定时任务
npx wrangler dev --test-scheduled

# 手动触发定时任务
curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=*+*+*+*+*"

# 部署
npx wrangler deploy

# D1 数据库操作
npx wrangler d1 create polynews-db
npx wrangler d1 execute polynews-db --command="SELECT * FROM articles" --local
npx wrangler d1 execute polynews-db --file=./src/db/schema.sql --remote

# 生成 TypeScript 类型
npx wrangler types
```

## API 端点

```
GET /api/articles          # 获取文章列表（支持筛选）
GET /api/categories        # 获取所有分类
GET /api/sources           # 获取所有来源
```

### 查询参数

| 参数 | 说明 |
|------|------|
| `source` | 按来源筛选 |
| `category` | 按分类筛选 |
| `q` | 关键词搜索 |
| `from` | 起始时间 |
| `to` | 结束时间 |

## 数据库 Schema

```sql
-- 新闻文章表
CREATE TABLE articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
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

## 抓取器接口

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

## 开发规范

- 使用英文生成代码及注释
- 使用中文与用户对话、编写文档
- 复杂工具函数和应用逻辑必须生成测试
- 可视化图表使用 Mermaid 格式

## 设计文档

详细设计参见：[docs/superpowers/specs/2026-05-14-polynews-design.md](docs/superpowers/specs/2026-05-14-polynews-design.md)
