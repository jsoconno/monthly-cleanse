import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {CalendarDays, ShoppingBasket, CookingPot, BookOpen, ChefHat, Settings2, ChevronRight, ArrowUpRight, Search, Printer, ArrowRight} from 'lucide-react'
import {Button} from './ui/button'
import {Checkbox} from './ui/checkbox'
import {Tabs,TabsList,TabsTrigger} from './ui/tabs'
import {Progress} from './ui/progress'
import {Dialog,DialogContent,DialogTitle,DialogDescription} from './ui/dialog'
import plan from './plan'
import './styles.css'

const {weeks,recipes,stock}=plan
const days='Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')
const tabs=[['Plan',CalendarDays],['Shop',ShoppingBasket],['Prep',CookingPot],['Recipes',BookOpen]]
const times=['6:30 am','7:00 am','7:00 am','7:00 am','7:00 am','7:10 am','7:30 am','3:00 pm','3:00 pm','3:00 pm','10:00 am','10:00 am','10:00 am']
const slot=i=>times[i]||(i<20?'12:30 pm':i===27?'Prep first':'6:30 pm')
const storage='monthly-cleanse:v1'
function read(){try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}}
const initial=read()
function since(date){
 const t=new Date()
 return Math.floor((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.parse(date))/86400000)
}
function Switch({items,index,change}){
 return <Tabs value={String(index)} onValueChange={v=>change(+v)}><TabsList className="w-full h-11 p-1 rounded-xl">{items.map((s,i)=><TabsTrigger className="text-xs sm:text-sm rounded-lg" key={s} value={String(i)}>{s}</TabsTrigger>)}</TabsList></Tabs>
}
function App(){
 const [checks,setChecks]=useState(initial.checks||{}),[date,setDate]=useState(initial.date||'')
 const [day,setDay]=useState(date?Math.min(27,Math.max(0,since(date))):initial.day||0)
 const [tab,setTab]=useState(0),[modal,open]=useState(null),[query,search]=useState(''),[saved,save]=useState(true)
 const w=Math.floor(day/7),d=day%7,week=weeks[w],list=week.days[d]
 const [trip,setTrip]=useState(d>2?1:0),[prep,setPrep]=useState(d>2?1:0)
 useEffect(()=>{try{localStorage.setItem(storage,JSON.stringify({checks,date,day}))}catch{save(false)}},[checks,date,day])
 const toggle=k=>setChecks(c=>({...c,[k]:!c[k]}))
 const go=t=>{setTab(t);window.scrollTo(0,0)}
 function choose(n){setDay(n);setTrip(n%7>2?1:0);setPrep(n%7>2?1:0)}
 const batch=trip===2?stock:week.shop[trip]
 const ns=trip===2?'month':'trip'+w+trip
 const prepGroups=prep===0?{
 'Freezer packs':['Label 14 individual bags. Freeze 2 peeled bananas and 2 cups wild blueberries in each. Use two bags each morning.','Keep cilantro and oranges fresh. Reserve separate fruit for the afternoon blends.'],
 'Monday to Wednesday':['Group 2 celery bunches for Monday, 4 large cucumbers for Tuesday, and 4 apples, 2 cucumbers and 8 celery sticks for Wednesday. Juice fresh.','Set aside three berry bowls. Each takes a cup each of strawberries, blueberries, raspberries and blackberries. Rinse and add honey at serving.','Reserve 12 romaine leaves, 6 bananas and 12 dates for Tuesday’s boats. Make date caramel on Monday.','For each of two soup nights set aside 4 cups spinach, 2 cups grape tomatoes, 1 celery stick, 1 garlic clove, an orange and 2 basil leaves. Add half an avocado and blend fresh.']
 }:{'Thursday to Sunday':['Keep four days of smoothie packs frozen. Check the remaining herbs before shopping.','Portion two more berry bowls. Keep weekend fruit whole until serving.','Set aside greens for Thursday juice, 12 romaine leaves for mango boats and 5 large potatoes for Friday.','Reserve 4 cups spinach for Saturday soup and 1 cup for Friday pesto.',week.broth]}
 const groups=tab===1?batch:prepGroups
 const prefix=tab===1?ns:'prep'+w+prep
 const keys=tab===0?list.map(i=>day+'-'+i):Object.values(groups).flat().map(x=>prefix+x)
 const done=keys.filter(k=>checks[k]).length
 const r=recipes[modal]
 const tips=['Blend and refrigerate the date caramel for tomorrow’s banana boats.','Set aside 4 apples, 2 medium cucumbers and 8 celery sticks for tomorrow’s juice.','Restock after dinner. Keep eight daily smoothie packs frozen for Thursday through Sunday.','Save five large potatoes for Friday fries.','Check the weekend fruit and reserve four cups of spinach for tomorrow’s soup.',week.broth,w===3?'Review your pantry and reset the checklists in settings when you want to start again.':'Check next week’s groceries before heading to the store.']
 const title=[days[d], 'Shopping list','Kitchen prep','Recipe library'][tab]
 return <>
 <header><div className="wrap bar"><button className="brand" onClick={()=>go(0)}><ChefHat/>Monthly Cleanse</button>
 <nav>{tabs.map(([label,Icon],i)=><button key={label} aria-pressed={i===tab} onClick={()=>go(i)}><Icon size={18}/>{label}</button>)}</nav>
 <Button variant="outline" size="icon" aria-label="Plan settings" onClick={()=>open('settings')}><Settings2/></Button></div></header>
 <main className="wrap">
 {!saved&&<p>Storage unavailable. Progress will last for this tab only.</p>}
 <div className="toolbar"><div><small>{tab===3?'32 RECIPES FOR TWO':'WEEK '+(w+1)+' OF 4'+(tab===0?'   /   DAY '+(day+1):'')}</small><h1>{title}</h1></div>
 {tab!==3?<select aria-label="Select week" value={w} onChange={e=>choose(+e.target.value*7+d)}>{weeks.map((_,i)=><option key={i} value={i}>Week {i+1}</option>)}</select>:<Button variant="outline" onClick={()=>window.print()}><Printer/>Print</Button>}</div>
 {tab===0&&<div className="weekdays">{days.map((s,i)=><button key={s} aria-pressed={i===d} onClick={()=>choose(w*7+i)}>{s.slice(0,3)}<strong>{date?new Date(Date.parse(date)+(7*w+i)*86400000).getUTCDate():w*7+i+1}</strong></button>)}</div>}
 {tab===0?<div className="layout"><section className="card">
 <div className="flex justify-between items-center"><h2>Daily menu</h2><span className="muted">{done} of {keys.length} done</span></div>
 <Progress aria-label="Meal progress" value={done/keys.length*100} className="h-1.5 mt-4 mb-2"/>
 {[...list].sort((a,b)=>(b===27)-(a===27)).map(i=><div className="row" key={i}>
 <Checkbox aria-label={'Complete '+recipes[i].name} checked={!!checks[day+'-'+i]} onCheckedChange={()=>toggle(day+'-'+i)}/>
 <button onClick={()=>open(i)}><span className="time">{slot(i)}</span><b className={checks[day+'-'+i]?'checked':''}>{recipes[i].name}</b><ChevronRight size={16}/></button></div>)}</section>
 <aside><div className="card intro"><img src="./breakfast.jpg" alt="Honey berries, fresh citrus and blueberry smoothies"/><div className="inside"><small>FOUR WEEKS FOR TWO</small><h2>Before you cook</h2><p>Check the monthly pantry list, then shop on Sunday and Wednesday. Every recipe makes enough to share.</p><Button onClick={()=>{setTrip(d>=2?1:0);go(1)}}>View shopping list <ArrowRight/></Button></div></div>
 <section className="card tip"><small>LOOKING AHEAD</small><p>{tips[d]}</p><Button variant="outline" onClick={()=>{setPrep(d>=2?1:0);go(2)}}>Open prep guide</Button></section></aside></div>
 :tab===3?<><label className="search"><Search size={19}/><input value={query} placeholder="Search recipes or ingredients" onChange={e=>search(e.target.value)}/></label>
 <div className="catalog">{recipes.map((x,i)=>[x.name,...x.ingredients].join(' ').toLowerCase().includes(query.toLowerCase().trim())&&<button className="card" onClick={()=>open(i)} key={i}><small>{String(i+1).padStart(2,'0')} / {x.mins} MIN</small><h2>{x.name}</h2><span>{x.tool} <ChevronRight size={15}/></span></button>)}</div><p className="empty">No matches. Try another ingredient.</p></>
 :<><Switch items={tab===1?['Sunday','Wednesday','Monthly bulk']:['Sunday prep','Wednesday prep']} index={tab===1?trip:prep} change={tab===1?setTrip:setPrep}/>
 <div className="instructions"><p>{tab===1?['For Monday through Wednesday, including all 28 bananas for the daily freezer packs. Check Monthly bulk for frozen fruit and pantry goods.','Shop after Wednesday dinner for Thursday through Sunday. The daily smoothie bananas are already frozen.','Four weeks of frozen fruit and pantry staples. Check your stock first. Seasonings, fresh ginger and turmeric are assumed on hand.'][trip]:'Prep for two. Check each task as you finish it.'}</p><Button variant="outline" onClick={()=>window.print()}><Printer/>Print</Button></div>
 {tab===1&&trip!==2&&<p className="muted mb-4">Measured juices are in addition to whole fruit. Round partial produce up and subtract leftovers.</p>}
 <section className="card"><div className="flex gap-4 items-center"><b className="whitespace-nowrap">{done} of {keys.length}</b><Progress aria-label="Checklist progress" value={done/keys.length*100}/></div></section>
 <div className="groups">{Object.entries(groups).map(([group,items])=><section className="card" key={group}><h2>{group}</h2>{items.map(x=><label key={x} className="task"><Checkbox checked={!!checks[prefix+x]} onCheckedChange={()=>toggle(prefix+x)}/><span className={checks[prefix+x]?'checked':''}>{x}</span></label>)}</section>)}</div>
 <Button variant="outline" onClick={()=>{if(confirm('Clear only this checklist?'))setChecks(Object.fromEntries(Object.entries(checks).filter(([k])=>!keys.includes(k))))}}>Clear checklist</Button></>}
 <footer>Independent meal planner inspired by Medical Medium. Recipe names do not establish health benefits. Adapt meals to your nutritional needs. <a href="https://github.com/jsoconno/monthly-cleanse">GitHub</a></footer>
 </main>
 <Dialog open={modal!==null} onOpenChange={v=>!v&&open(null)}><DialogContent className="max-h-[88dvh] overflow-auto sm:max-w-xl">
 {r?<><small>RECIPE {String(modal+1).padStart(2,'0')}</small><DialogTitle className="text-2xl">{r.name}</DialogTitle><DialogDescription>For two · About {r.mins} minutes · {r.tool}</DialogDescription>
 <ul className="grid gap-2 sm:grid-cols-2 bg-slate-50 p-4 rounded-lg">{r.ingredients.map(x=><li key={x}>{x}</li>)}</ul><p>{r.method}</p>
 {r.link&&<a className="flex gap-1 items-center" href={r.link} target="_blank" rel="noreferrer">Original recipe or inspiration <ArrowUpRight size={16}/></a>}
 <Button variant="outline" onClick={()=>window.print()}><Printer/>Print recipe</Button></>:<>
 <DialogTitle>Plan settings</DialogTitle><DialogDescription>Checks and dates stay in this browser. They don’t sync across devices.</DialogDescription>
 <label>Start Monday<input type="date" className="block border rounded p-2 mt-2" value={date} onChange={e=>{const v=e.target.value;if(v&&new Date(v).getUTCDay()!==1){alert('Choose a Monday to match the shopping schedule.');return}setDate(v);choose(v?Math.min(27,Math.max(0,since(v))):0)}}/></label>
 <p>Set a start date to open on the current day each visit. Leave it blank to browse by day number.</p>
 <Button onClick={()=>open(null)}>Done</Button><Button variant="outline" onClick={()=>{if(confirm('Clear every checklist and start date in this browser?')){setChecks({});setDate('');choose(0);go(0);open(null)}}}>Reset all progress</Button></>}
 </DialogContent></Dialog>
 </>
}
createRoot(document.getElementById('root')).render(<App/>)
