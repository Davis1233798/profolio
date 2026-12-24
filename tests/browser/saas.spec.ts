import { test, expect } from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,'LanguageModel',{configurable:true,value:{
      availability:async()=> 'available',
      create:async()=>({prompt:async(text:string)=>text,destroy:()=>{}})
    }});
  });
});

test.use({viewport:{width:375,height:820}});
test('SaaS directory, mutual matches and chat isolation',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#saas a')).toHaveCount(9);
  await page.locator('#saas a').first().click();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  const card=page.locator('.lab-profile');
  const box=await card.boundingBox();
  if(!box) throw Error('Profile missing');
  await page.mouse.move(box.x+35,box.y+65);
  await page.mouse.down();
  await page.mouse.move(box.x+150,box.y+65);
  await page.mouse.up();
  await page.getByRole('textbox').fill('Hello Mia');
  await page.getByRole('textbox').press('Enter');
  await expect(page.getByText(/Hello Mia/)).toBeVisible();
  await page.getByRole('button',{name:/本機 AI|local AI/}).click();
  const prompt=page.getByText(/^Metric:/);
  await expect(prompt).toContainText('1 of 1');
  await expect(prompt).not.toContainText('Hello Mia');
  await page.getByRole('button',{name:/喜歡|Like/}).click();
  await expect(page.getByRole('button',{name:'Leo'})).toHaveCount(0);
  await page.getByRole('button',{name:/封鎖|Block/}).click();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByText(/Hello Mia/)).toHaveCount(0);
  await expect(page.locator('.lab-metric')).toContainText('50%');
});
test('a cancelled booking releases its slot',async({page})=>{
  await page.goto('/saas/booking');
  const slot=page.getByRole('button',{name:'09:00',exact:true});
  await slot.click();
  await page.getByRole('button',{name:/確認預約|Book/}).click();
  await expect(slot).toBeDisabled();
  await expect(page.getByRole('button',{name:/本機 AI|local AI/})).toBeVisible();
  await page.getByRole('button',{name:/取消預約|Cancel/}).click();
  await expect(slot).toBeEnabled();
});
for(const site of ['support','projects']){
 test(site+' assignment and lifecycle',async({page})=>{
  await page.goto('/saas/'+site);
  await page.getByRole('textbox').fill('Review');
  await page.getByRole('checkbox').check();
  await page.getByRole('textbox').press('Enter');
  const row=page.locator('article').filter({hasText:'Review'});
  await row.locator('select').selectOption('Kai');
  await page.getByRole('button',{name:/本機 AI|local AI/}).click();
  const prompt=page.getByText(/^Metric:/);
  await expect(prompt).toContainText('1 of 4');
  await expect(prompt).not.toContainText('Review');
  await expect(prompt).not.toContainText('Kai');
  await row.locator('button').click();
  await row.locator('button').click();
  await expect(row.locator('select')).toHaveValue('Kai');
  await expect(page.locator('.lab-metric')).toContainText('50%');
  await row.locator('button').click();
  await expect(page.locator('.lab-metric')).toContainText('25%');
 });
}
for(const site of ['dating','booking','projects','support','hiring','billing','academy','rentals','knowledge']){
 test(site+' mobile and analytics',async({page})=>{
  await page.goto('/saas/'+site);
  await expect(page.locator('.bs-sample')).toContainText(site.toUpperCase());
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}

test("subscription retries, cancellation, profile separation and reset",async({page})=>{
 await page.goto("/saas/billing");
 const account=page.getByLabel("測試帳號");
 const button=(name:string)=>page.getByRole("button",{name});
 await page.locator("article").filter({hasText:"Team"}).getByRole("button").click();
 await page.getByRole("checkbox").check();
 await button("模擬付款").click();
 await expect(page.getByText("付款失敗，未入帳。")).toBeVisible();
 await expect(page.locator(".lab-work h2")).toContainText("NT$ 0");
 await button("重試付款").click();
 await button("模擬續訂").click();
 await expect(page.locator(".lab-metric")).toContainText("2 / 3");
 await page.reload();
 await expect(page.locator(".lab-work h2")).toContainText("NT$ 990");
 await account.selectOption("kai@example.test");
 await expect(page.locator(".lab-work h2")).toContainText("NT$ 0");
 await account.selectOption("mia@example.test");
 await button("取消方案").click();
 await button("確認取消").click();
 await expect(page.locator(".lab-work h2")).toContainText("NT$ 0");
 await expect(page.locator(".lab-metric")).toContainText("2 / 3");
 await button("重設本站示範").click();
 await expect(page.locator(".lab-metric")).toContainText("0 / 0");
});
test("recruiter schedules interview and makes an offer",async({page})=>{
 await page.goto("/saas/hiring");
 await page.getByLabel("應徵者代號").fill("Test92");
 await page.getByRole("button",{name:"新增應徵"}).click();
 const row=page.locator("article").filter({hasText:"Test92"});
 await row.getByRole("button",{name:"安排面試"}).click();
 await row.getByRole("button",{name:"確認錄取"}).click();
 await expect(row).toContainText("錄取");
 await expect(page.locator(".lab-metric")).toContainText("2 / 3");
});
test("lesson retry and completion persist",async({page})=>{
 await page.goto("/saas/academy");
 const click=(name:string)=>page.getByRole("button",{name,exact:true}).click();
 await click("2");
 await expect(page.locator(".lab-metric")).toContainText("0 / 3");
 await click("1");await click("下一單元");await click("15%");await click("下一單元");await click("統計口徑");
 await page.reload();
 await expect(page.locator(".lab-metric")).toContainText("3 / 3");
});
test("rental filters, tour, lease and vacancy",async({page})=>{
 await page.goto("/saas/rentals");
 await page.getByLabel("每月預算上限").selectOption("15000");
 await expect(page.locator("article")).toHaveCount(2);
 await page.getByRole("button",{name:"收藏",exact:true}).first().click();
 await page.getByRole("checkbox").check();
 await expect(page.locator("article")).toHaveCount(1);
 for(const name of ["預約看屋","模擬簽約","模擬退租"])await page.getByRole("button",{name}).click();
 await expect(page.locator(".lab-metric")).toContainText("1 / 3");
});
test("retrieval uses matching sources only and handles misses",async({page})=>{
 await page.goto("/saas/knowledge");
 await page.locator("summary").click();
 await page.getByLabel("文件標題").fill("KITE");
 await page.getByLabel("測試文件內容").fill("sample 99");
 await page.getByRole("button",{name:"加入文件"}).click();
 const query=page.getByLabel("問題",{exact:true});
 await query.fill("KITE");await query.press("Enter");
 await expect(page.locator("article")).toContainText("sample 99");
 await page.getByRole("button",{name:/本機 AI 摘要/}).click();
 await expect(page.getByText(/^Answer in English/)).toContainText("sample 99");
 await expect(page.getByText(/^Answer in English/)).not.toContainText("退費");
 await query.fill("zzzzzz");await query.press("Enter");
 await expect(page.getByText(/查無來源，請/)).toBeVisible();
 await expect(page.locator(".lab-metric")).toContainText("1 / 2");
});
