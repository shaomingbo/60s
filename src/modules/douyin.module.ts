import { Common } from '../common.ts'

import type { RouterMiddleware } from '@oak/oak'

class ServiceDouyin {
  handle(): RouterMiddleware<'/douyin'> {
    return async (ctx) => {
      const data = await this.#fetch()

      switch (ctx.state.encoding) {
        case 'text':
          ctx.response.body = `抖音实时热搜\n\n${data
            .map((e, idx) => `${idx + 1}. ${e.title}`)
            .slice(0, 20)
            .join('\n')}`
          break

        case 'markdown':
          ctx.response.body = `# 抖音实时热搜\n\n${data
            .slice(0, 20)
            .map(
              (e, idx) =>
                `### ${idx + 1}. [${e.title}](${e.link})${e.hotValueDesc ? ` \`${e.hotValueDesc}\`` : ''}\n\n${e.cover ? `![${e.title}](${e.cover})\n\n` : ''}---\n`,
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

  async #fetch() {
    const api = 'https://aweme-lq.snssdk.com/aweme/v1/hot/search/list/?aid=1128&version_code=880'
    const { data = {} } = await (await fetch(api)).json()
    const { word_list = [] } = data
    const list = word_list as {
      article_detail_count: number
      aweme_infos: null
      can_extend_detail: boolean
      discuss_video_count: number
      display_style: number
      drift_info: null
      event_time: number
      group_id: string
      hot_value: number
      hotlist_param: string
      label: number
      position: number
      related_words: null
      sentence_id: string
      sentence_tag: number
      video_count: number
      word: string
      word_cover: {
        uri: string
        url_list: string[]
      }
      word_sub_board: null | number[]
      word_type: number
      room_count?: number
    }[]

    const DOUYIN_TAG_MAP: Record<number, string> = {
      1: '新',
      2: '荐',
      3: '热',
      4: '爆',
    }

    return list.map((e) => ({
      title: e?.word,
      tag: DOUYIN_TAG_MAP[e?.label] || null,
      hotValue: e?.hot_value ?? null,
      hotValueDesc: e?.hot_value ? `热度: ${e.hot_value}` : null,
      cover: e?.word_cover?.url_list[0] || null,
      detail: null as string | null,
      link: e?.word ? `https://www.douyin.com/search/${encodeURIComponent(e.word)}` : '',
    }))
  }
}

export const serviceDouyin = new ServiceDouyin()
