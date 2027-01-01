// 檢查角色庫和所有選人的地方：node scripts/people-check.mjs http://localhost:5199/
// 一次匯入好幾張、搜尋、標籤、整理、收藏、排序都記得住；短信、群聊、角色手機、空間用同一套找人；身分也能加標籤和刪除。
import assert from 'node:assert/strict'
import { openWithFakeApi } from './fake-api.mjs'

const base = process.argv[2] ?? 'http://localhost:5199/'
const { page, find, go, runSteps } = await openWithFakeApi(base)
await page.setViewportSize({ width: 360, height: 640 })
const shelf = () => find('[data-part=people-shelf] .name').allInnerTexts()
const search = (words) => page.getByRole('searchbox').last().fill(words)
const card = (name, tags) => ({ name: `${name}.json`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ spec: 'chara_card_v2', data: { name, description: `${name}的设定`, first_mes: '你好。', tags } })) })
const wide = async (where) => assert.equal(await page.evaluate(() => [...document.querySelectorAll('.screen .body, [data-part=sheet] .body')].some((x) => x.scrollWidth > x.clientWidth + 1)), false, `${where}：左右超出畫面`)

async function library() {
  await go('character/home')
  await find('input[type=file]').setInputFiles([card('沈砚', ['古风', '年上']), card('周野', ['校园']), card('顾南星', ['校园', '竹马']), card('白鹭', []), { name: '坏的.json', mimeType: 'application/json', buffer: Buffer.from('{') }])
  await page.getByText('已导入 4 张角色卡，1 张无法导入').waitFor()
  await page.getByText('共 7 位').waitFor()
  await wide('封面')
  await find('[data-tag="校园"]').click()
  assert.deepEqual((await shelf()).sort(), ['周野', '顾南星'].sort())
  await search('竹马'); assert.deepEqual(await shelf(), ['顾南星'])
  await search('没有这个人'); await page.getByText('没有符合条件的结果').waitFor()
  await search(''); await find('[data-tag=""]').click()
  await find('[data-act=sort]').click(); await page.getByRole('radio', { name: '名字' }).click()
  await find('[data-act=look]').click(); await find('[data-part=people-shelf].row').waitFor(); await wide('列表')
  // 進去再回來、重新載入，排序、排法和搜尋都還在。
  await search('校园'); await find('[data-part=people-shelf] a.hit').first().click(); await find('[data-screen=character-edit]').waitFor()
  await find('[data-back]').click(); await find('[data-screen=character-list]').waitFor()
  assert.equal(await page.getByRole('searchbox').inputValue(), '校园')
  await page.reload(); await page.getByText('共 7 位').waitFor()
  await find('[data-act=sort]').getByText('名字').waitFor(); await find('[data-part=people-shelf].row').waitFor()
}
async function arrange() {
  await search(''); await find('[data-act=arrange]').click()
  for (const name of ['沈砚', '白鹭']) await page.getByRole('checkbox', { name }).click()
  await find('[data-act=tags]').click()
  const box = find('[data-part=tag-field] input')
  await box.fill('主线，古风'); await box.press('Enter')
  await find('[data-act=save-tags]').click(); await find('[data-tag="主线"]').getByText('2').waitFor()
  await find('[data-act=pin]').click(); await find('[data-tag="#pinned"]').getByText('2').waitFor()
  await find('[data-act=arrange]').click()
  assert.deepEqual((await shelf()).slice(0, 2).sort(), ['沈砚', '白鹭'].sort(), '收藏的要在最前面')
  // 原本的標籤不能被蓋掉。
  await find('[data-tag="年上"]').getByText('1').waitFor()
  await page.reload(); await find('[data-tag="主线"]').getByText('2').waitFor()
}
async function edit() {
  await find('[data-part=people-shelf] a.hit').filter({ hasText: '白鹭' }).click()
  const field = find('[data-part=tag-field]')
  await field.getByRole('button', { name: '移除标签「主线」' }).click()
  await field.locator('[data-tag="竹马"]').click()
  await field.locator('input').fill('新标签')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await find('[data-screen=character-list]').waitFor(); await find('[data-tag="新标签"]').waitFor()
  await find('[data-tag="竹马"]').getByText('2').waitFor(); await find('[data-tag="主线"]').getByText('1').waitFor()
}
async function pickers() {
  await go('sms/home'); await page.getByRole('button', { name: /新短信|新建/ }).first().click()
  await search('古风'); assert.deepEqual((await find('[data-person] .name').allInnerTexts()).sort(), ['沈砚', '白鹭'].sort()); await wide('短信')
  await page.keyboard.press('Escape')
  await go('chat/home'); await page.getByRole('button', { name: '新对话' }).click()
  await find('[data-act=group]').click(); await find('[data-pick=c1]').click()
  await search('周野'); await page.getByRole('checkbox', { name: '选择 周野' }).click(); await wide('群聊')
  await page.getByRole('button', { name: '完成（2）' }).waitFor()
  await page.keyboard.press('Escape')
  await go('space/home'); await find('button.compose').click(); await find('[data-act=more]').click()
  await search('顾'); await page.getByRole('checkbox', { name: '选择 顾南星' }).click(); await find('[data-act=done]').click()
  await find('.chip[aria-pressed=true]').filter({ hasText: '顾南星' }).waitFor(); await page.keyboard.press('Escape')
  await go('his-phone/home'); await find('[data-person=c1] [data-part=his-wall]').waitFor(); await wide('角色手機')
  await search('校园'); assert.equal(await find('.desk [data-person]').count(), 2)
  await find('.desk [data-person]').first().click(); await find('[data-screen^=his-phone]').waitFor()
}
async function persona() {
  await go('persona/home'); await wide('身分')
  await find('[data-person=u2] .hit').click()
  await find('[data-part=tag-field] input').fill('画室'); await find('[data-part=tag-field] input').press('Enter')
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await find('[data-tag="画室"]').click(); assert.deepEqual(await shelf(), ['画画的我'])
  await page.getByRole('button', { name: '使用「画画的我」' }).click(); await find('[data-person=u2] .now').waitFor()
  await find('[data-tag=""]').click(); await find('[data-person=u1] .hit').click(); await find('[data-act=remove]').click()
  await page.getByRole('button', { name: '删除', exact: true }).click(); await page.getByText('共 1 个').waitFor()
  await find('[data-person=u2] .hit').click(); await find('[data-part=tag-field]').waitFor()
  assert.equal(await find('[data-act=remove]').count(), 0, '最後一個身分不能刪')
}
await runSteps([library, arrange, edit, pickers, persona], 'Import, search, tags, arranging, pickers, phones and personas passed')
