import {ROLES} from '../game/roles.js'
import {ROLE_VOICES} from '../content/voices.js'
import {button,circle} from './controls.js'

export function chooseBuyer(active){
  const r=ROLES[active]??ROLES.trader
  return `<div class="shade" data-do="resume"></div>
  <section class="sheet sheet-buyers" role="dialog" aria-modal="true" aria-label="选择买家">
    ${circle('close','返回','resume','close')}
    <h2>选择买家</h2>
    <div class="buyer-intro" style="--coat:${r.color}">
      <div class="buyer-preview">
        <canvas id="role-preview" aria-label="拖动旋转角色"></canvas>
        <button id="outfit" aria-pressed="false" type="button">看全身</button>
      </div>
      <div class="buyer-text"><small>NO. ${r.tag}　${r.profession}</small><h3>${r.name}<span class="temper">${ROLE_VOICES[active]?.temper??''}</span></h3>
      <div>${r.skill}</div><div class="weak">${r.flaw}</div><small class="buyer-style">${r.style}</small></div>
    </div>
    <div class="buyers">${Object.entries(ROLES).map(([key,role],index)=>`<button style="--coat:${role.color}" data-do="role-${key}" aria-pressed="${active===key}">
      <i aria-hidden="true" style="--cell:${index*100/(Object.keys(ROLES).length-1)}%"></i><span>${role.name}<small>${role.profession}</small></span></button>`).join('')}</div>
    ${button('paddle','以'+r.name+'的身份入场','role-start','gold forward')}
  </section>`
}
