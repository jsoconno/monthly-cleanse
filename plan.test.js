import test from 'node:test'
import assert from 'node:assert/strict'
import plan from './src/plan.js'
const {recipes,weeks,stock}=plan
test('All recipes are reachable and complete',()=>{
 assert.equal(recipes.length,32)
 assert.deepEqual(new Set(weeks.flatMap(w=>w.days.flat())),new Set(recipes.keys()))
 for (const r of recipes) assert.ok(r.ingredients.length&&r.name&&r.method&&r.mins&&r.tool)
})
test('Four weekly plans and both shopping trips',()=>{
 assert.equal(weeks.length,4)
 for (const [i,w] of weeks.entries()){
  assert.equal(w.days.length,7)
  for(const d of w.days)assert.ok(d.includes(0)&&d.includes(6))
  assert.equal(w.days.flat().filter(n=>n===20).length,3)
  assert.ok([23,24,25,26].every(n=>w.days[4].includes(n)))
  assert.ok(w.days[6].includes(28+i))
  assert.equal(w.days[6].includes(27),i%2===0)
  const totals=suffix=>w.shop.flatMap(t=>Object.values(t).flat()).filter(s=>s.endsWith(' '+suffix)).reduce((n,s)=>n+parseInt(s),0)
  assert.equal(totals('bananas'),62)
  assert.equal(totals('red apples'),22)
 }
 assert.ok(stock.Freezer.includes('112 cups frozen wild blueberries'))
})
