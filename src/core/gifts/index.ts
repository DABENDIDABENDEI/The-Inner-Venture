// 禮物：有哪些、大概多少錢、在哪種店買、長什麼樣子。錢包、聊天和角色手機都用這份；角色自己取的名稱照關鍵字挑一張最像的圖。
// 加一樣見 scripts/art/gifts.mjs。名稱和店名在核心語言檔 common.gifts、common.shops。
const files = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' })

export const SHOPS = ['flower', 'dessert', 'drink', 'food', 'home', 'book', 'digital', 'jewel', 'beauty', 'clothes', 'toy', 'mart', 'cinema', 'other'] as const
export type Shop = (typeof SHOPS)[number]
/** price 是元。words：名稱裡有這些字就用這張圖，排在前面的先比對。 */
interface Def { price: number; shop: Shop; words: RegExp }

const DEFS = {
  flowers: { price: 99, shop: 'flower', words: /花束|玫瑰|鲜花|鮮花|百合|郁金香|鬱金香|向日葵|满天星|滿天星|洋桔梗|花(?!茶|生|瓶)/ },
  cake: { price: 58, shop: 'dessert', words: /蛋糕|布丁|泡芙|慕斯|提拉米苏|提拉米蘇|马卡龙|馬卡龍|甜点|甜點|甜品|饼|餅|面包|麵包/ },
  tea: { price: 18, shop: 'drink', words: /奶茶|果茶|咖啡|拿铁|拿鐵|可可|饮料|飲料|珍珠奶|汽水|果汁/ },
  chocolate: { price: 88, shop: 'dessert', words: /巧克力|糖/ },
  plush: { price: 129, shop: 'toy', words: /玩偶|公仔|娃娃|小熊|毛绒|毛絨|抱枕|玩具|手办|手辦/ },
  scarf: { price: 159, shop: 'clothes', words: /围巾|圍巾|毛衣|手套|帽|外套|衣|裙|鞋|袜|襪|披肩|毯/ },
  ring: { price: 1314, shop: 'jewel', words: /戒指|对戒|對戒|戒/ },
  necklace: { price: 899, shop: 'jewel', words: /项链|項鍊|項鏈|手链|手鍊|手鏈|耳环|耳環|耳钉|耳釘|胸针|胸針|首饰|首飾|手镯|手鐲|发夹|髮夾|吊坠|吊墜/ },
  perfume: { price: 520, shop: 'beauty', words: /香水|香氛(?!蜡|蠟)|护手霜|護手霜|沐浴|护肤|護膚|面膜|精油/ },
  lamp: { price: 79, shop: 'home', words: /灯|燈|水晶球|音乐盒|音樂盒|摆件|擺件|星空/ },
  book: { price: 45, shop: 'book', words: /书(?!包)|書(?!包)|小说|小說|诗集|詩集|画册|畫冊|手账|手帳|笔记本|筆記本|日记本|日記本|相册|相簿|明信片|贺卡|賀卡|信纸|信紙|钢笔|鋼筆|笔|筆/ },
  record: { price: 168, shop: 'book', words: /唱片|黑胶|黑膠|专辑|專輯|磁带|磁帶|CD|吉他|乐器|樂器/i },
  camera: { price: 1999, shop: 'digital', words: /相机|相機|拍立得|胶片|膠片|底片|镜头|鏡頭/ },
  phones: { price: 699, shop: 'digital', words: /耳机|耳機|音箱|音响|音響|手机|手機|平板|电脑|電腦|键盘|鍵盤|充电|充電/ },
  mug: { price: 49, shop: 'home', words: /杯|保温|保溫|餐具|碗(?!面|麵)|花瓶/ },
  umbrella: { price: 39, shop: 'mart', words: /伞|傘|雨衣/ },
  warm: { price: 19.9, shop: 'mart', words: /暖宝宝|暖寶寶|暖手|热水袋|熱水袋|药|藥|退烧|退燒|感冒|维生素|維生素|维他命|維他命|创可贴|創可貼|口罩|热敷|熱敷/ },
  lipstick: { price: 320, shop: 'beauty', words: /口红|口紅|唇|化妆|化妝|眼影|腮红|腮紅|指甲/ },
  watch: { price: 1299, shop: 'jewel', words: /手表|手錶|腕表|腕錶|怀表|懷錶|闹钟|鬧鐘/ },
  keyring: { price: 25, shop: 'toy', words: /钥匙|鑰匙|挂件|掛件|徽章|贴纸|貼紙|书包|書包|钱包|錢包|包包|包$/ },
  fruit: { price: 36, shop: 'mart', words: /草莓|水果|樱桃|櫻桃|葡萄|苹果|蘋果|橘|橙|西瓜|芒果|蓝莓|藍莓|桃/ },
  candle: { price: 138, shop: 'beauty', words: /蜡烛|蠟燭|香薰|熏香|薰香/ },
  game: { price: 399, shop: 'digital', words: /游戏|遊戲|手柄|卡带|卡帶|拼图|拼圖|积木|積木|桌游|桌遊/ },
  ticket: { price: 80, shop: 'cinema', words: /票|电影|電影|演唱会|演唱會|展览|展覽|门券|門券|机票|機票/ },
  meal: { price: 32, shop: 'food', words: /饭|飯|面(?!包|膜)|麵(?!包)|粥|汤|湯|外卖|外賣|便当|便當|寿司|壽司|火锅|火鍋|炸鸡|炸雞|烧烤|燒烤|早餐|午餐|晚餐|夜宵|宵夜|零食|吃/ },
  wish: { price: 66, shop: 'other', words: /$^/ },
} satisfies Record<string, Def>

export type GiftArt = keyof typeof DEFS
export const GIFT_ARTS = Object.keys(DEFS) as GiftArt[]
/** 看不出是什麼時用的那張。不列在目錄裡。 */
export const ANY_GIFT: GiftArt = 'wish'
const defs: Record<GiftArt, Def> = DEFS

const known = (id?: string): GiftArt => (id && id in DEFS ? id as GiftArt : ANY_GIFT)
export const giftSrc = (art?: string): string => files[`./art/${known(art)}.webp`]
export const giftPrice = (art?: string): number => defs[known(art)].price
export const giftShop = (art?: string): Shop => defs[known(art)].shop
/** 這個名稱最像哪一張。 */
export const giftArtOf = (name: string): GiftArt => GIFT_ARTS.find((id) => defs[id].words.test(name)) ?? ANY_GIFT
