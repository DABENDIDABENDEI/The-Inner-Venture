// 內建的常用城市：沒有網路也能選，也補上線上搜尋找不到的中文地名。
// 每行是一個地區；城市寫「名稱 緯度 經度」，名稱是「簡體/繁體/英文」，繁體和簡體一樣時中間空著。
const LIST = `
台湾/台灣/Taiwan: 台北//Taipei 25.04 121.56, 新北//New Taipei 25.01 121.47, 桃园/桃園/Taoyuan 24.99 121.30, 台中//Taichung 24.16 120.65, 台南//Tainan 23.00 120.23, 高雄//Kaohsiung 22.62 120.30, 基隆//Keelung 25.13 121.74, 新竹//Hsinchu 24.81 120.97, 竹北//Zhubei 24.83 121.00, 苗栗//Miaoli 24.57 120.82, 彰化//Changhua 24.08 120.54, 南投//Nantou 23.91 120.68, 云林/雲林/Yunlin 23.71 120.54, 嘉义/嘉義/Chiayi 23.48 120.45, 屏东/屏東/Pingtung 22.68 120.49, 宜兰/宜蘭/Yilan 24.70 121.74, 花莲/花蓮/Hualien 23.98 121.60, 台东/台東/Taitung 22.76 121.14, 澎湖//Penghu 23.57 119.58, 金门/金門/Kinmen 24.45 118.38, 马祖/馬祖/Matsu 26.15 119.93
中国大陆/中國大陸/Mainland China: 北京//Beijing 39.90 116.41, 上海//Shanghai 31.23 121.47, 天津//Tianjin 39.13 117.20, 重庆/重慶/Chongqing 29.56 106.55, 广州/廣州/Guangzhou 23.13 113.26, 深圳//Shenzhen 22.54 114.06, 东莞/東莞/Dongguan 23.02 113.75, 佛山//Foshan 23.02 113.12, 珠海//Zhuhai 22.27 113.58, 汕头/汕頭/Shantou 23.35 116.67, 成都//Chengdu 30.57 104.07, 武汉/武漢/Wuhan 30.59 114.31, 西安//Xi’an 34.34 108.94, 杭州//Hangzhou 30.27 120.16, 南京//Nanjing 32.06 118.80, 苏州/蘇州/Suzhou 31.30 120.59, 无锡/無錫/Wuxi 31.49 120.31, 宁波/寧波/Ningbo 29.87 121.54, 温州/溫州/Wenzhou 28.00 120.67, 青岛/青島/Qingdao 36.07 120.38, 济南/濟南/Jinan 36.65 117.12, 郑州/鄭州/Zhengzhou 34.75 113.63, 厦门/廈門/Xiamen 24.48 118.09, 福州//Fuzhou 26.07 119.30, 泉州//Quanzhou 24.87 118.68, 长沙/長沙/Changsha 28.23 112.94, 沈阳/瀋陽/Shenyang 41.81 123.43, 大连/大連/Dalian 38.91 121.61, 哈尔滨/哈爾濱/Harbin 45.80 126.53, 长春/長春/Changchun 43.82 125.32, 南昌//Nanchang 28.68 115.86, 合肥//Hefei 31.82 117.23, 石家庄/石家莊/Shijiazhuang 38.04 114.51, 太原//Taiyuan 37.87 112.55, 南宁/南寧/Nanning 22.82 108.37, 桂林//Guilin 25.27 110.29, 贵阳/貴陽/Guiyang 26.65 106.63, 昆明//Kunming 25.04 102.72, 海口//Haikou 20.04 110.20, 三亚/三亞/Sanya 18.25 109.51, 兰州/蘭州/Lanzhou 36.06 103.83, 西宁/西寧/Xining 36.62 101.78, 银川/銀川/Yinchuan 38.49 106.23, 呼和浩特//Hohhot 40.84 111.75, 乌鲁木齐/烏魯木齊/Urumqi 43.83 87.62, 拉萨/拉薩/Lhasa 29.65 91.17
: 香港//Hong Kong 22.32 114.17, 澳门/澳門/Macao 22.20 113.54, 新加坡//Singapore 1.35 103.82
日本//Japan: 东京/東京/Tokyo 35.68 139.65, 横滨/橫濱/Yokohama 35.44 139.64, 大阪//Osaka 34.69 135.50, 京都//Kyoto 35.01 135.77, 神户/神戶/Kobe 34.69 135.20, 名古屋//Nagoya 35.18 136.91, 札幌//Sapporo 43.06 141.35, 福冈/福岡/Fukuoka 33.59 130.40, 仙台//Sendai 38.27 140.87, 冲绳/沖繩/Okinawa 26.21 127.68
韩国/韓國/South Korea: 首尔/首爾/Seoul 37.57 126.98, 釜山//Busan 35.18 129.08, 仁川//Incheon 37.46 126.71, 济州/濟州/Jeju 33.50 126.53
马来西亚/馬來西亞/Malaysia: 吉隆坡//Kuala Lumpur 3.14 101.69, 槟城/檳城/Penang 5.42 100.33, 新山//Johor Bahru 1.49 103.74, 怡保//Ipoh 4.60 101.09, 马六甲/馬六甲/Malacca 2.20 102.23, 古晋/古晉/Kuching 1.55 110.36, 亚庇/亞庇/Kota Kinabalu 5.97 116.07
泰国/泰國/Thailand: 曼谷//Bangkok 13.76 100.50, 清迈/清邁/Chiang Mai 18.79 98.99, 普吉//Phuket 7.88 98.39
越南//Vietnam: 河内/河內/Hanoi 21.03 105.85, 胡志明市//Ho Chi Minh City 10.82 106.63, 岘港/峴港/Da Nang 16.05 108.20
菲律宾/菲律賓/Philippines: 马尼拉/馬尼拉/Manila 14.60 120.98
印尼//Indonesia: 雅加达/雅加達/Jakarta -6.21 106.85, 巴厘岛/峇里島/Bali -8.67 115.21
美国/美國/United States: 纽约/紐約/New York 40.71 -74.01, 洛杉矶/洛杉磯/Los Angeles 34.05 -118.24, 旧金山/舊金山/San Francisco 37.77 -122.42, 圣何塞/聖荷西/San Jose 37.34 -121.89, 西雅图/西雅圖/Seattle 47.61 -122.33, 芝加哥//Chicago 41.88 -87.63, 波士顿/波士頓/Boston 42.36 -71.06, 休斯敦/休士頓/Houston 29.76 -95.37, 达拉斯/達拉斯/Dallas 32.78 -96.80, 华盛顿/華盛頓/Washington 38.91 -77.04, 费城/費城/Philadelphia 39.95 -75.17, 亚特兰大/亞特蘭大/Atlanta 33.75 -84.39, 迈阿密/邁阿密/Miami 25.76 -80.19, 拉斯维加斯/拉斯維加斯/Las Vegas 36.17 -115.14, 檀香山//Honolulu 21.31 -157.86
加拿大//Canada: 多伦多/多倫多/Toronto 43.65 -79.38, 温哥华/溫哥華/Vancouver 49.28 -123.12, 蒙特利尔/蒙特婁/Montreal 45.50 -73.57, 卡尔加里/卡加利/Calgary 51.04 -114.07, 渥太华/渥太華/Ottawa 45.42 -75.70
英国/英國/United Kingdom: 伦敦/倫敦/London 51.51 -0.13, 曼彻斯特/曼徹斯特/Manchester 53.48 -2.24, 伯明翰/伯明罕/Birmingham 52.49 -1.89, 爱丁堡/愛丁堡/Edinburgh 55.95 -3.19
法国/法國/France: 巴黎//Paris 48.86 2.35, 里昂//Lyon 45.76 4.84
德国/德國/Germany: 柏林//Berlin 52.52 13.41, 慕尼黑//Munich 48.14 11.58, 法兰克福/法蘭克福/Frankfurt 50.11 8.68
意大利/義大利/Italy: 罗马/羅馬/Rome 41.90 12.50, 米兰/米蘭/Milan 45.47 9.19
西班牙//Spain: 马德里/馬德里/Madrid 40.42 -3.70, 巴塞罗那/巴塞隆納/Barcelona 41.39 2.17
荷兰/荷蘭/Netherlands: 阿姆斯特丹//Amsterdam 52.37 4.90
瑞士//Switzerland: 苏黎世/蘇黎世/Zurich 47.38 8.54
澳大利亚/澳洲/Australia: 悉尼/雪梨/Sydney -33.87 151.21, 墨尔本/墨爾本/Melbourne -37.81 144.96, 布里斯班/布里斯本/Brisbane -27.47 153.03, 珀斯/伯斯/Perth -31.95 115.86, 阿德莱德/阿德萊德/Adelaide -34.93 138.60
新西兰/紐西蘭/New Zealand: 奥克兰/奧克蘭/Auckland -36.85 174.76, 惠灵顿/威靈頓/Wellington -41.29 174.78
阿联酋/阿聯酋/United Arab Emirates: 迪拜/杜拜/Dubai 25.20 55.27
`

export interface City { id: string; /** 照 LOCALES 的順序：簡體、繁體、英文。 */ names: string[]; area: string[]; lat: number; lon: number }

const ways = (s: string): string[] => {
  const [cn, tw, en = ''] = s.trim().split('/')
  return [cn, tw || cn, en]
}

export const CITIES: City[] = LIST.trim().split('\n').flatMap((line) => {
  const at = line.indexOf(':')
  const area = ways(line.slice(0, at))
  return line.slice(at + 1).split(',').map((x) => {
    const [, name, lat, lon] = /^(.+) (\S+) (\S+)$/.exec(x.trim())!
    const names = ways(name)
    return { id: `c-${names[0]}`, names, area, lat: Number(lat), lon: Number(lon) }
  })
})
