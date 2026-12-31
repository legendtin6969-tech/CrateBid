import {svg} from './icons.js'
export const pad=n=>String(n).padStart(2,'0')
export const timer=n=>`<div class="clock glass" id="clock">${svg('time')}<b id="clock-label">00:${pad(Math.ceil(n))}</b><span class="timer-bar"><i></i></span></div>`
export const circle=(name,label,action,cls='')=>`<button type="button" aria-label="${label}" title="${label}" class="round glass ${cls}" data-do="${action}">${svg(name)}</button>`
export const button=(name,label,action,cls='gold',sub='',disabled=false)=>`<button type="button" class="btn ${cls}" data-do="${action}" ${disabled?'disabled':''}>${name?svg(name):''}<span>${label}${sub?'<small>'+sub+'</small>':''}</span>${cls.includes('forward')?svg('next','end'):''}</button>`
export const dots=(n,svgName='star')=>Array.from({length:3},(_,i)=>`<i class="${i<n?'on':''}">${svg(svgName)}</i>`).join('')
