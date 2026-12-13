import type { HisPhoneRepo } from './repo'
import type { HisAppData, LockInfo } from '../types'

const lock: LockInfo = { hint: '提示：你们第一次见面的日子', notice: { from: '波斯小猫猫', text: '今天也要早点回家哦', time: '现在' } }
const CODE = '0520'

const data: HisAppData = {
  memo: [
    { id: 'm1', title: '她喜欢的', body: '布丁要焦糖的，不要芒果。\n下雨天会想听慢歌。\n怕黑，但不承认。', date: '置顶', pinned: true },
    { id: 'm2', title: '周年纪念', body: '订花（白色桔梗）\n写一张卡片，不要太肉麻\n她说想去海边', date: '5月12日' },
    { id: 'm3', title: '下班买', body: '猫粮、牛奶、她说的那款护手霜', date: '昨天' },
  ],
  album: [
    { id: 'a1', tone: 0, caption: '她睡着的时候', date: '昨天' },
    { id: 'a2', tone: 2, caption: '一起看的晚霞', date: '周六' },
    { id: 'a3', tone: 5, caption: '暹罗偷吃布丁', date: '周三' },
    { id: 'a4', tone: 1, caption: '她画的我', date: '上周' },
    { id: 'a5', tone: 3, caption: '第一次约会的车票', date: '去年' },
    { id: 'a6', tone: 4, caption: '雨夜', date: '去年' },
  ],
  chats: [
    { id: 'c1', name: '小林', seed: 3, time: '21:30', lines: [{ from: 'them', text: '周末打球吗' }, { from: 'him', text: '不了，要陪她' }, { from: 'them', text: '……又是她' }, { from: 'him', text: '嗯，一直都是她' }] },
    { id: 'c2', name: '妈妈', seed: 5, time: '昨天', lines: [{ from: 'them', text: '什么时候带她回来吃饭' }, { from: 'him', text: '等她准备好' }] },
    { id: 'c3', name: '花店', seed: 2, time: '5月10日', lines: [{ from: 'him', text: '白色桔梗，十二号下午送到' }, { from: 'them', text: '好的，卡片写什么呢？' }, { from: 'him', text: '我自己写' }] },
  ],
  browser: [
    { id: 'b1', kind: 'search', text: '女朋友失眠怎么办', time: '02:13' },
    { id: 'b2', kind: 'search', text: '热可可怎么煮才好喝', time: '昨天' },
    { id: 'b3', kind: 'page', text: '海边民宿推荐 | 适合两个人的小镇', time: '昨天' },
    { id: 'b4', kind: 'search', text: '暹罗猫可以吃布丁吗', time: '周三' },
    { id: 'b5', kind: 'search', text: '怎么写不肉麻的情书', time: '5月11日' },
  ],
}

const repo: HisPhoneRepo = {
  async lock() { return { ...lock, notice: { ...lock.notice } } },
  async unlock(code) { return code === CODE },
  async app(id) { return structuredClone(data[id]) },
}

export default repo
