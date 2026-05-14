# 获取新闻

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  version: 1.0.0
paths:
  /api/articles:
    get:
      summary: 获取新闻
      deprecated: false
      description: 返回新闻列表，每次返回 50 条新闻，通过 page 参数指定页数。
      tags: []
      parameters:
        - name: page
          in: query
          description: 页码，默认为第一页。
          required: false
          example: ''
          schema:
            type: string
        - name: source
          in: query
          description: 若有，仅筛选指定的新闻源。
          required: false
          example: ''
          schema:
            type: string
        - name: category
          in: query
          description: 若有，仅筛选指定的分类。
          required: false
          schema:
            type: string
      responses:
        '200':
          description: ''
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ArticlesResponse'
          headers: {}
          x-apifox-name: 成功
          x-apifox-ordering: 0
      security: []
      x-apifox-folder: ''
      x-apifox-status: developing
      x-run-in-apifox: https://app.apifox.com/web/project/8243709/apis/api-455272780-run
components:
  schemas:
    ArticlesResponse:
      type: object
      properties:
        success:
          type: boolean
          description: 请求是否成功
        data:
          type: array
          items:
            $ref: '#/components/schemas/Article'
          description: 文章数据
        hasMore:
          type: boolean
          description: 是否还有更多数据
        error:
          type: string
          description: 若请求失败，失败原因
      required:
        - success
        - data
        - hasMore
      x-apifox-orders:
        - success
        - data
        - hasMore
        - error
      x-apifox-ignore-properties: []
      x-apifox-folder: ''
    Article:
      type: object
      properties:
        id:
          type: string
        title:
          type: string
        summary:
          type: string
        url:
          type: string
        source:
          type: string
        category:
          type: array
          items:
            type: string
        publishedAt:
          type: integer
      required:
        - id
        - title
        - summary
        - url
        - source
        - publishedAt
        - category
      x-apifox-orders:
        - id
        - title
        - summary
        - url
        - source
        - category
        - publishedAt
      x-apifox-ignore-properties: []
      x-apifox-folder: ''
  responses: {}
  securitySchemes: {}
servers:
  - url: http://127.0.0.1:8787
    description: 开发环境
security: []

```