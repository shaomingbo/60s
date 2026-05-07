import { Common, dayjs, TZ_SHANGHAI } from '../common.ts'

import type { RouterMiddleware } from '@oak/oak'

class ServiceWeibo {
  handle(): RouterMiddleware<'/weibo'> {
    return async (ctx) => {
      const category = ctx.request.url.searchParams.get('category')?.trim() || ''
      const all = await this.#fetch()
      const data = category
        ? all.filter((e) => e.category?.split(',').map((c) => c.trim()).includes(category))
        : all

      switch (ctx.state.encoding) {
        case 'text':
          ctx.response.body = `${this.#title(category)}\n\n${data
            .map((e, i) => `${i + 1}. ${e.title}${e.hotValueDesc ? ` (${e.hotValueDesc})` : ''}`)
            .slice(0, 20)
            .join('\n')}`
          break

        case 'markdown':
          ctx.response.body = `# ${this.#title(category)}\n\n${data
            .slice(0, 20)
            .map(
              (e, i) =>
                `${i + 1}. [${e.title}](${e.link})${e.hotValueDesc ? ` \`${e.hotValueDesc}\`` : ''}${e.category ? ` \`${e.category}\`` : ''}`,
            )
            .join('\n')}`
          break

        case 'json':
        default:
          ctx.response.body = Common.buildJson(data)
          break
      }
    }
  }

  #title(category: string) {
    return category ? `微博实时热搜 · ${category}` : '微博实时热搜'
  }

  #formatHot(value: number | null | undefined): string | null {
    if (!value || value < 0) return null
    if (value < 10000) return String(value)
    if (value < 1_0000_0000) return `${(value / 10000).toFixed(1).replace(/\.0$/, '')}万`
    return `${(value / 1_0000_0000).toFixed(2).replace(/\.?0+$/, '')}亿`
  }

  async #fetch() {
    const api = 'https://weibo.com/ajax/statuses/hot_band'
    const response = await fetch(api, {
      headers: {
        'User-Agent': Common.chromeUA,
        Accept: 'application/json, text/plain, */*',
        Referer: 'https://weibo.com/hot/search',
      },
    })
    const { data = {} } = await response.json()
    const list = (data?.band_list || []) as Item[]

    return list.map((e) => {
      const hotValue = typeof e.raw_hot === 'number' ? e.raw_hot : null
      return {
        title: e.word,
        tag: e.label_name || null,
        hotValue,
        hotValueDesc: this.#formatHot(hotValue),
        cover: null as string | null,
        detail: e.detail_tag?.content || null,
        link: `https://s.weibo.com/weibo?q=${encodeURIComponent(e.word_scheme || e.word)}`,
        category: e.category || null,
        fieldTag: e.field_tag || null,
        onboardTime: e.onboard_time
          ? dayjs.unix(e.onboard_time).tz(TZ_SHANGHAI).format('YYYY-MM-DD HH:mm:ss')
          : null,
      }
    })
  }
}

export const serviceWeibo = new ServiceWeibo()

interface Item {
  word: string
  word_scheme: string
  category: string
  raw_hot: number
  num: number
  label_name: string
  small_icon_desc?: string
  is_new?: number
  onboard_time: number
  realpos: number
  rank: number
  field_tag: string
  note: string
  detail_tag?: {
    read_score?: number
    domain_score?: number
    discuss_score?: number
    search_score?: number
    public_score?: number
    quality_score?: number
    content: string
  }
  topic_flag?: number
  star_word?: number
  fun_word?: number
}
