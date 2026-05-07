import { Common } from '../common.ts'

import type { RouterMiddleware } from '@oak/oak'

class ServiceZhihuTopSearch {
  handle(): RouterMiddleware<'/zhihu/topsearch'> {
    return async (ctx) => {
      const data = await this.#fetch()

      switch (ctx.state.encoding) {
        case 'text':
          ctx.response.body = `知乎搜索热榜\n\n${data
            .map((e, i) => `${i + 1}. ${e.query}${e.label ? ` [${e.label}]` : ''}`)
            .join('\n')}`
          break

        case 'markdown':
          ctx.response.body = `# 知乎搜索热榜\n\n${data
            .map((e, i) => `${i + 1}. [${e.queryDisplay}](${e.link})${e.label ? ` \`${e.label}\`` : ''}`)
            .join('\n')}`
          break

        case 'json':
        default:
          ctx.response.body = Common.buildJson(data)
          break
      }
    }
  }

  async #fetch() {
    const api = 'https://www.zhihu.com/api/v4/search/recommend_query/v2'
    const response = await fetch(api, {
      headers: { 'User-Agent': Common.chromeUA },
    })
    const json = (await response.json()) as { recommend_queries?: { queries?: Item[] } }
    const queries = json?.recommend_queries?.queries || []

    return queries.map((e) => ({
      query: e.query,
      queryDisplay: e.query_display || e.query,
      label: e.label || null,
      icon: e.image_item?.icon_url?.startsWith('http') ? e.image_item.icon_url : null,
      link: `https://www.zhihu.com/search?q=${encodeURIComponent(e.query)}&type=content`,
    }))
  }
}

export const serviceZhihuTopSearch = new ServiceZhihuTopSearch()

interface Item {
  query: string
  query_display?: string
  real_query?: string
  label?: string
  image_item?: {
    icon_url?: string
    width?: number
    height?: number
  }
  type?: string
  uuid?: string
}
