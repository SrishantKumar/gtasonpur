import {people,rides,model} from '../vehicles/fleet.js'
const $=id=>document.getElementById(id)
const valid=(list,id)=>Object.hasOwn(list,id)?id:Object.keys(list)[0]
export function preload(){
  return Promise.all([model(valid(people,localStorage.character)),model(valid(rides,localStorage.vehicle))])
}
export async function garage(nav){
  const {p}=nav,modal=$('garage'),apply=$('apply'),status=$('feedback')
  const params=new URLSearchParams(location.search)
  let character=valid(people,localStorage.character),vehicle=valid(rides,localStorage.vehicle)
  p.night=(params.get('night')??localStorage.night??'1')==='1'
  function updateLight(){
    $('lightName').textContent=p.night?'Day mode':'Night mode'
    $('night').setAttribute('aria-pressed',String(p.night))
  }
  updateLight()
  $('night').onclick=()=>{
    p.night=!p.night
    localStorage.night=p.night?'1':'0'
    updateLight()
    $('night').blur()
  }
  function cards(list,container){
    for(const [id,label] of Object.entries(list)){
      const card=document.createElement('button')
      card.dataset.model=id
      card.innerHTML='<img alt="" src="/models/'+id+'.webp"><span>'+label+'</span>'
      card.onclick=()=>{
        if(list===people)character=id
        else vehicle=id
        mark()
      }
      $(container).append(card)
    }
  }
  cards(people,'people');cards(rides,'rides')
  function mark(){
    modal.querySelectorAll('[data-model]').forEach(el=>{
      el.setAttribute('aria-pressed',String([character,vehicle].includes(el.dataset.model)))
    })
    status.textContent=people[character]+'  ·  '+rides[vehicle]+(p.mounted?'':'  ·  Parked at the red marker')
  }
  function close(){
    if(apply.disabled)return
    modal.close();p.paused=false;$('customize').blur()
  }
  $('cancel').onclick=close
  modal.oncancel=e=>{e.preventDefault();close()}
  $('customize').onclick=()=>{
    if(modal.open)return close()
    if(p.paused)return
    p.paused=true;character=p.character;vehicle=p.vehicle
    mark();modal.showModal()
  }
  apply.onclick=async()=>{
    apply.disabled=true;status.textContent='Loading models…'
    modal.querySelectorAll('button:not(#apply)').forEach(el=>el.disabled=true)
    try{
      await nav.select(character,vehicle)
      localStorage.character=character;localStorage.vehicle=vehicle
      apply.disabled=false;close()
    }catch(e){
      console.error(e);status.textContent='Could not load this selection. Try again.'
    }finally{modal.querySelectorAll('button').forEach(el=>el.disabled=false)}
  }
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='KeyG'&&!p.aerial)$('customize').click()
    if(e.code==='KeyN'&&!p.paused)$('night').click()
  })
  await nav.select(character,vehicle)
}
