// Remember only actions and remarks shown at the table. The private plan,
// the current lot and any unspoken intentions do not belong in this ledger.
import {ROLES} from './roles.js'

const totals=['met','raised','jumped','bought','lost','outspoken','heldBack']
const blank=()=>({met:0,raised:0,jumped:0,bought:0,lost:0,outspoken:0,heldBack:0,last:[]})
export function rememberTable(profile,row) {
  const {lot,bids,winner,margin}=row
  const opening=lot.order.find(seat=>lot.styles[seat].phrase)
  profile.tables??={}
  for(const seat of lot.order){
    const {role,phrase}=lot.styles[seat]
    const bidsHere=bids.filter(b=>b.seat===seat)
    const words=seat===opening?phrase:bidsHere.find(b=>b.line)?.line??''
    const bid=bidsHere.at(-1)?.price??0
    const won=seat===winner
    const record=profile.tables[role]??=blank()
    record.met++
    record.raised+=Number(bid>0)
    record.jumped+=Number(bidsHere.some(b=>b.leap))
    record.bought+=Number(won)
    record.lost+=Number(won&&margin<0)
    if(words){
      record.outspoken++
      if(!bid)record.heldBack++
    }
    record.last=[{words,bid,margin:won?margin:null},...record.last.slice(0,2)]
  }
}

const safeAmount=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1e10
export function readTables(input){
  const tables={}
  for(const id of Object.keys(ROLES)){
    const r=input?.[id]
    if(!r||!totals.every(k=>safeAmount(r[k])&&r[k]>=0&&r[k]<=r.met)||
      r.lost>r.bought||r.bought>r.raised||r.jumped>r.raised||r.heldBack>r.outspoken||
      r.heldBack+r.raised>r.met||!Array.isArray(r.last)||r.last.length!==Math.min(3,r.met))continue
    if(!r.last.every(t=>typeof t?.words==='string'&&t.words.length<=48&&!/[<>&"']/u.test(t.words)&&
      safeAmount(t.bid)&&t.bid>=0&&(t.margin===null||t.bid>0&&safeAmount(t.margin))))continue
    tables[id]=Object.fromEntries(totals.map(k=>[k,r[k]]))
    tables[id].last=r.last.map(({words,bid,margin})=>({words,bid,margin}))
  }
  return tables
}
