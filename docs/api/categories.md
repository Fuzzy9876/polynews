# 获取分类

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  version: 1.0.0
paths:
  /api/categories:
    get:
      summary: 获取分类
      deprecated: false
      description: 返回所有分类。
      tags: []
      parameters: []
      responses:
        '200':
          description: ''
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/SourcesResponse'
          headers: {}
          x-apifox-name: 成功
          x-apifox-ordering: 0
      security: []
      x-apifox-folder: ''
      x-apifox-status: developing
      x-run-in-apifox: https://app.apifox.com/web/project/8243709/apis/api-458025892-run
components:
  schemas:
    SourcesResponse:
      type: object
      properties:
        success:
          type: boolean
          description: 请求是否成功
        data:
          type: array
          items:
            type: string
          description: 所有新闻源
        error:
          type: string
          description: 若请求失败，失败原因
      x-apifox-orders:
        - success
        - data
        - error
      required:
        - success
        - data
      x-apifox-ignore-properties: []
      x-apifox-folder: ''
  responses: {}
  securitySchemes: {}
servers:
  - url: http://127.0.0.1:8787
    description: 开发环境
security: []

```