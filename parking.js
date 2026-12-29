'use strict';
(() => {
const $ = (selector, node=document) => node.querySelector(selector);
const $$ = (selector, node=document) => Array.from(node.querySelectorAll(selector));
const lots = [
  {title:'Открытая',desc:'На улице, под охраной',image:'open',rate:100},
  {title:'Крытая',desc:'Под крышей, без отопления',image:'covered',rate:200},
  {title:'Тёплый бокс',desc:'В отапливаемом помещении',image:'heated',rate:300}
];
const passengerLimit = 5;
const rides = [
  {title:'Не нужен',price:0,desc:'Только парковка'},
  {title:'До аэропорта',price:600,desc:'С парковки к вылету'},
  {title:'Из аэропорта',price:600,desc:'Встреча после прилёта'},
  {title:'Туда и обратно',price:1200,desc:'Две поездки'}
];
const photos = [
  ['open','Открытая парковка','Автомобили на открытой площадке АЭРО24'],
  ['covered','Крытая парковка','Крытое помещение для машин без отопления'],
  ['heated','Тёплый бокс','Машины в отапливаемом боксе'],
  ['van','Трансфер','Белый автомобиль трансфера'],
  ['gate','Въезд на парковку','Зелёные ворота с белым КПП'],
  ['road','Подъезд к АЭРО24','Съезд с дороги к парковке АЭРО24'],
  ['lounge','Зона ожидания','Место для отдыха на парковке']
];
const modal=$('#dialog'), content=$('#body-dialog'), dock=$('#dock');
const defaultState=()=>({start:today()+1,finish:today()+7,inTime:'10:00',outTime:'18:00',spot:0,ride:0,people:1});
let state=defaultState(), panel='', previous='', trigger=null;
const days = s => s.finish-s.start+1;
const total = s => days(s)*lots[s.spot].rate + rides[s.ride].price;
const ticket = (editable=false,summary=false) => FlightTicket({
  s:state, space:lots[state.spot], ride:rides[state.ride], days:days(state), total:total(state),editable,summary
});
function renderLots(){
  $('#lot-grid').innerHTML=lots.map((item,i)=>`
    <article class="lot magic-card" data-index="${i}">
      <button class="lot-photo" data-photo="${i}" aria-label="Увеличить фото · ${item.title}">
        <img loading="lazy" decoding="async" src="assets/${item.image}.webp" alt="${photos[i][2]}">
        <span class="lot-view">${icon('expand')}</span>
      </button>
      <div class="lot-copy">
        <div class="lot-bottom"><h3>${item.title}</h3><span class="lot-rate">${roubles(item.rate)} <small>/ день</small></span></div>
        <p>${item.desc}</p>
        <div class="lot-info"><span class="quote"><small data-val="sumlabel"></small><b data-rate="${item.rate}"></b></span>
          <button class="pick" data-pick="${i}" type="button"></button>
        </div>
      </div>
    </article>`).join('');
}
function update(){
  const s=state;
  const values={
    start:fmt(s.start)+', '+s.inTime,finish:fmt(s.finish)+', '+s.outTime,
    spot:lots[s.spot].title,ride:s.ride?rides[s.ride].title:'Добавить',
    range:fmt(s.start)+' — '+fmt(s.finish),sumlabel:'За '+period(days(s)),sum:roubles(total(s)),
    rideCTA:s.ride?'Изменить трансфер':'Добавить трансфер'
  };
  $$('[data-val]').forEach(node=>{
    if(node.dataset.val==='sum')MagicUI.numberTicker(node,total(s));
    else node.textContent=values[node.dataset.val];
  });
  $$('[data-rate]').forEach(node=>MagicUI.numberTicker(node,days(s)*Number(node.dataset.rate)));
  $('[data-val=rideCTA]').nextElementSibling.outerHTML=icon(s.ride?'edit':'plus');
  for(const [key,i] of [['start','arrival'],['finish','departure']]){
    const b=$(`[data-do="${i}"]`);
    b.title=fmt(s[key],true);
    const year=$('.sr',b);
    if(year)year.textContent=', '+dayDate(s[key]).getUTCFullYear()+' год';
  }
  $$('[data-pick]').forEach((btn,i)=>{
    const selected=i===s.spot;
    btn.setAttribute('aria-pressed',selected);
    btn.setAttribute('aria-label',(selected?'Выбрано · ':'Выбрать · ')+lots[i].title);
    btn.innerHTML=selected?icon('check')+'Выбрано':'Выбрать'+icon('arrow');
    btn.closest('.lot').classList.toggle('picked',selected);
  });
}
function showPanel(view,title,html,parent=''){
  previous=parent;
  panel=view;
  modal.dataset.view=view;
  content.innerHTML=`<div class="dialog-head">${parent?`<button type="button" class="icon-btn" data-back aria-label="Назад">${icon('prev')}</button>`:''}<h2 tabindex="-1" id="modal-heading">${title}</h2><button class="icon-btn" type="button" data-close aria-label="Закрыть">${icon('close')}</button></div>${html}`;
  if(!modal.open){
    document.documentElement.classList.add('in-dialog');
    modal.showModal();
  }
  $('#modal-heading').focus({preventScroll:true});
  modal.scrollTop=0;
  MagicUI.decorate(modal);
}
function close(){
  modal.close();
  document.documentElement.classList.remove('in-dialog');
  content.replaceChildren();
  panel=previous='';
  if(trigger?.isConnected && !trigger.closest('[hidden]'))trigger.focus({preventScroll:true});
  trigger=null;
}
function back(){
  if(previous)openView(previous);
  else close();
}
function dates(choose,parent){
  showPanel('calendar','Даты и время','<div id="cal"></div>',parent);
  DatePickerCompact($('#cal'),state,choose==='arrival'?'start':'finish',draft=>total({...state,...draft}),draft=>{
    Object.assign(state,draft);
    if(guest.sampleTime)Object.assign(guest,sampleFlight());
    update();
    back();
  });
}
function choose(kind,parent){
  const spot=kind==='spot', list=spot?lots:rides;
  showPanel(kind,spot?'Выберите парковку':'Трансфер',`
    <div class="panel-pad">
      <p class="lead">${spot?'Легковой автомобиль · за '+period(days(state))+' без трансфера':`Наш микроавтобус — 600 ₽ за поездку для всей группы до ${passengerLimit} человек, включая детей.`}</p>
      <div class="opts">${list.map((o,i)=>`
        <button type="button" data-option="${i}" aria-pressed="${state[kind]===i}">
          ${spot?`<span class="opt-pic"><img src="assets/${o.image}.webp" alt=""></span>`:''}
          <span class="opt-label">${o.title}<small>${o.desc}</small></span>
          <span class="opt-rate">${spot?roubles(o.rate*days(state)):roubles(o.price)}${spot?'<small>'+roubles(o.rate)+'/день</small>':''}</span>
          <span class="radio">${icon('check')}</span>
        </button>`).join('')}</div>
      ${spot?'':`<p class="panel-note">Для встречи в аэропорту укажите обратный рейс. Место согласуйте с водителем. Вас больше ${passengerLimit}? <a class="inline" href="tel:+79270318803">Позвоните на КПП</a>.</p>`}
    </div>`,parent);
  $$('[data-option]',modal).forEach(btn=>btn.onclick=()=>{
    state[kind]=Number(btn.dataset.option);
    update();
    back();
  });
}
function estimate(){
  showPanel('price','Стоимость',`<div class="panel-pad">
    ${ticket(true)}
    <p class="panel-note">Считаем все календарные дни, включая заезд и выезд. Время указано по Казани.</p>
    <button class="action full" type="button" data-go="checkout">Забронировать ${icon('arrow')}</button>
  </div>`);
}
function trucks(){
  const list=[['Грузовой фургон',200],['Грузовой автомобиль',250],['Спецтехника',350],['Сельхозтехника',500]];
  showPanel('other','Грузовики и техника',`<div class="panel-pad">
    <p class="lead">На выбранный срок с ${fmt(state.start)} по ${fmt(state.finish)} · ${period(days(state))}</p>
    <dl class="other-list">${list.map(([name,rate])=>`<div><dt>${name}<small>${roubles(rate)} в день</small></dt><dd>${roubles(rate*days(state))}</dd></div>`).join('')}</dl>
    <p class="panel-note">Прицеп к легковой машине или фургону добавит 100 ₽ в день. Место для техники и машин с прицепом уточните на КПП.</p>
    <a class="action full" href="tel:+79270318803">${icon('phone')} Позвонить на КПП</a>
  </div>`);
}
function maps(){
  const coord='55.591728, 49.353694';
  const links=[
    ['Яндекс Карты','https://yandex.ru/maps/?rtext=~55.591728%2C49.353694&amp;rtt=auto'],
    ['2ГИС','https://2gis.ru/kazan/firm/70000001118006530'],
    ['Google Карты','https://www.google.com/maps/dir/?api=1&amp;destination=55.591728%2C49.353694&amp;travelmode=driving']
  ];
  showPanel('maps','Маршрут до парковки',`<div class="panel-pad">
    <p class="lead">Татарстан, Лаишевский район, территория Производственная Кирби, здание 1</p>
    <div class="route-photos">${[5,4].map(i=>`<button data-photo="${i}" aria-label="Увеличить · ${photos[i][1]}"><img src="assets/${photos[i][0]}.webp" alt="${photos[i][2]}">${icon('expand')}</button>`).join('')}</div>
    <div class="menu-list">${links.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name}${icon('arrow-up')}</a>`).join('')}</div>
    <button class="copy-coords sub" id="coords">${coord} ${icon('copy')}</button>
    <div class="copied" role="status"></div>
  </div>`);
  $('#coords').onclick=async()=>{
    const notice=$('.copied');
    try{ await navigator.clipboard.writeText(coord); notice.textContent='Координаты скопированы'; }
    catch{notice.textContent=coord;}
  };
}
function menu(){
  showPanel('menu','Меню',`<div class="panel-pad">
    <div class="menu-list">${$$('.top nav a').map(a=>`<a href="${a.hash}">${a.textContent}${icon('next')}</a>`).join('')}</div>
    <a class="thin-link" href="tel:+79270318803">${icon('phone')} +7 927 031-88-03</a>
    <button type="button" class="action full" data-go="checkout">Забронировать ${icon('arrow')}</button>
  </div>`);
  $$('.menu-list a',modal).forEach(a=>a.addEventListener('click',close));
}
let galleryIndex=0;
function gallery(index,parent=''){
  galleryIndex=index;
  showPanel('gallery','Фотографии АЭРО24',`
    <figure class="image-area"><img alt=""></figure>
    <div class="image-tools">
      <button aria-label="Предыдущее фото" data-delta="-1">${icon('prev')}</button>
      <div aria-live="polite"></div>
      <button aria-label="Следующее фото" data-delta="1">${icon('next')}</button>
    </div>`,parent);
  advance(0);
  $$('.image-tools button').forEach(b=>b.onclick=()=>advance(Number(b.dataset.delta)));
  let x=0,y=0;
  $('.image-area').ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY};
  $('.image-area').ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy) && e.touches.length===0)advance(dx>0?-1:1);
  };
}
function advance(amount){
  galleryIndex=(galleryIndex+amount+photos.length)%photos.length;
  const [file,name,alt]=photos[galleryIndex];
  const img=$('.image-area img');
  img.alt=alt; img.src=`assets/${file}.webp`;
  $('.image-tools div').innerHTML=`<strong>${name}</strong><small>${galleryIndex+1} / ${photos.length}</small>`;
}
// The preview keeps typed values in memory only. They are never put into links or sent.
let guest={};
function sampleFlight(){
  const at=Math.max(when(state.start,state.inTime),when(state.finish,state.outTime)-40*60000);
  return {landing:stamp(Math.floor(at/dayMs)),hour:new Date(at).toISOString().slice(11,16),sampleTime:true};
}
const field=(key,label,type='text',extra='')=>`<label class="field" for="f-${key}"><span>${label}</span>
  <input type="${type}" id="f-${key}" data-field="${key}" aria-describedby="hint-${key}" autocomplete="off" ${extra}>
  <small id="hint-${key}" aria-live="polite"></small></label>`;
function flightFields(){
  if(state.ride<2) return '';
  return `<div class="flight-fields">
    ${field('flight','Обратный рейс','text','placeholder="SU 1190" autocapitalize="characters" maxlength="12" required')}
    <div class="flight-pair">
      ${field('landing','Прилёт в Казань','date',`min="${stamp(state.start)}" max="${stamp(state.finish)}" required`)}
      ${field('hour','Время','time','required')}
    </div>
    <p>Пока нет билета? <button type="button" class="inline" data-edit="ride">Измените трансфер</button></p>
  </div>`;
}
function stepper(){
  return `<div class="people">
    <div><b>Пассажиры</b><small>До ${passengerLimit} человек, включая детей</small></div>
    <div class="counter"><button type="button" class="icon-btn" data-count="-1" aria-label="Уменьшить число пассажиров">${icon('minus')}</button>
      <output id="people" aria-live="polite">${state.people}</output>
      <button type="button" class="icon-btn" data-count="1" aria-label="Увеличить число пассажиров">${icon('plus')}</button>
    </div>
  </div>`;
}
function step(){
  $('#people').textContent=state.people;
  $('[data-count="-1"]').disabled=state.people<=1;
  $('[data-count="1"]').disabled=state.people>=passengerLimit;
}
function checkOut(){
  if(checkPeriod(state)){
    dates('arrival','');
    return;
  }
  showPanel('checkout','Бронирование',`
    <div class="book-layout">
      <form id="guest" autocomplete="off" novalidate>
        <div class="demo-hint"><div><b>Демоверсия</b><small>Используйте вымышленные данные. Заявка не отправится.</small></div>
        <button type="button" id="sample">Заполнить пример</button></div>
        <div class="mobile-plan">
          <button type="button" data-go="plan"><span><b>${lots[state.spot].title} · ${period(days(state))}</b><small>${fmt(state.start)}, ${state.inTime} — ${fmt(state.finish)}, ${state.outTime}</small></span>${icon('edit')}</button>
          <button type="button" data-edit="ride" class="inline">${state.ride?`Трансфер · ${rides[state.ride].title.toLowerCase()} ${icon('edit')}`:`Добавить трансфер от 600 ₽ ${icon('plus')}`}</button>
        </div>
        <div class="fields">
          ${field('name','Имя и фамилия','text','placeholder="Анна Петрова" maxlength="90" required')}
          ${field('phone','Телефон','tel','placeholder="+7 900 000-00-00" inputmode="tel" maxlength="23" required')}
          ${field('plate','Госномер с регионом','text','placeholder="А123ВС 116" autocapitalize="characters" maxlength="30" required')}
          <label class="toggle"><input type="checkbox" data-field="foreign"> Иностранный или другой формат</label>
        </div>
        ${state.ride?stepper()+flightFields()+`<details class="notes"><summary>Дети, багаж или пожелания ${icon('plus')}</summary>${field('note','Комментарий для водителя','text','placeholder="Например, нужно детское кресло" maxlength="250"')}</details>`:''}
      </form>
      <div class="desk-plan">${ticket(true)}</div>
    </div>
    <div class="dialog-foot checkout-foot"><button type="button" class="amount" data-go="plan"><small>Итого ${icon('info')}</small><b>${roubles(total(state))}</b></button>
      <button type="submit" form="guest" class="action">Показать бронь ${icon('arrow')}</button>
    </div>`);
  if(state.ride){
    $$('[data-count]').forEach(b=>b.onclick=()=>{
      state.people=Math.min(passengerLimit,Math.max(1,state.people+Number(b.dataset.count)));step();
    });
    step();
    if(guest.note)$('.notes').open=true;
  }
  fillFields();
  $('#guest').oninput=e=>{
    const f=e.target,key=f.dataset.field;
    if(!key)return;
    guest[key]=f.type==='checkbox'?f.checked:f.value;
    if(key==='hour'||key==='landing')guest.sampleTime=false;
    clearError(key==='foreign'?'plate':key);
    if(key==='foreign')plateLabel();
  };
  $('#sample').onclick=()=>{
    guest={name:'Анна Петрова',phone:'+7 900 000-00-00',plate:'А123ВС 116',foreign:false,flight:'SU 1190',...sampleFlight()};
    fillFields();
    $('#sample').innerHTML=icon('check')+' Пример готов';
    $('#sample').setAttribute('aria-live','polite');
  };
  $('#guest').onsubmit=e=>{
    e.preventDefault();
    if(checkPeriod(state)){dates('arrival','checkout');return}
    if(valid())success();
  };
}
function plateLabel(){
  const f=$('#f-plate');
  f.previousElementSibling.textContent=guest.foreign?'Госномер':'Госномер с регионом';
  f.placeholder=guest.foreign?'Введите номер':'А123ВС 116';
}
function fillFields(){
  $$('[data-field]',content).forEach(f=>{
    const key=f.dataset.field;
    if(f.type==='checkbox')f.checked=!!guest[key];
    else {f.value=guest[key]||'';clearError(key)}
  });
  plateLabel();
}
function clearError(key){
  const input=$('#f-'+key,modal);
  if(!input)return;
  input.removeAttribute('aria-invalid');
  $('#hint-'+key).textContent='';
}
function valid(){
  const errors={};
  if(!/^\p{L}[\p{L}\p{M}'’.-]*(?:\s+[\p{L}\p{M}'’.-]+)+$/u.test((guest.name||'').trim()))errors.name='Введите имя и фамилию';
  const phone=(guest.phone||'').trim();
  if(!/^\+?[\d ()-]+$/.test(phone)||!/^(?:[78])?[3489]\d{9}$/.test(phone.replace(/\D/g,'')))errors.phone='Укажите 10 цифр после +7';
  const number=(guest.plate||'').trim().toUpperCase();
  const compact=number.replace(/[-\s]/g,'');
  const ru=compact.match(/^[АВЕКМНОРСТУХABEKMHOPCTYX]\d{3}[АВЕКМНОРСТУХABEKMHOPCTYX]{2}(\d{2,3})$/u);
  if(guest.foreign?(!/^[\p{N}\p{L} .-]{2,30}$/u.test(number)||compact.length<2||/^(НЕТ|БЕЗНОМЕРА|NOPLATE)$/u.test(compact)):(!ru || /^0+$/.test(ru[1])))
    errors.plate=guest.foreign?'Проверьте госномер':'Укажите номер с регионом, например А123ВС 116';
  if(state.ride>=2){
    const flight=(guest.flight||'').toUpperCase().replace(/[\s-]+/g,'').replace(/^(СУ|ДП|ФВ)(?=\d)/,s=>({'СУ':'SU','ДП':'DP','ФВ':'FV'})[s]);
    if(!/^(?:[A-Z][A-Z0-9]|[0-9][A-Z]|[A-Z]{3})[0-9]{1,4}[A-Z]?$/.test(flight))errors.flight='Например, SU 1190';
    const landing=Date.parse(guest.landing)/dayMs;
    if(!Number.isFinite(landing)||landing<state.start||landing>state.finish)errors.landing='Выберите дату в период стоянки';
    if(!guest.hour)errors.hour='Укажите время';
    const arrival=when(landing,guest.hour);
    if(!errors.landing&&!errors.hour&&(arrival<when(state.start,state.inTime)||arrival>when(state.finish,state.outTime)))
      errors.hour='Вне периода стоянки';
  }
  const keys=Object.keys(errors);
  $$('[data-field]').forEach(f=>clearError(f.dataset.field));
  for (const key of keys){
    $('#f-'+key).setAttribute('aria-invalid','true');
    $('#hint-'+key).textContent=errors[key];
  }
  if(keys.length)$('#f-'+keys[0]).focus();
  return keys.length===0;
}
function success(){
  showPanel('success','Пример брони',`<div class="panel-pad">
    <p class="lead success-note">Демо · заявка не отправлена, место не занято.</p>
    ${ticket(false,true)}
    <div class="demo-end"><button class="action full" type="button" data-close>Готово ${icon('check')}</button>
    <button class="inline" type="button" data-reset>Начать заново</button></div>
  </div>`,'checkout');
  const plate=document.createElement('span');
  plate.className='ticket-plate';
  plate.textContent=guest.plate.trim().toUpperCase();
  $('.t-head',modal).append(plate);
  if(state.ride>=2){
    const landing=document.createElement('p');
    landing.className='t-detail';
    landing.textContent='Прилёт · '+guest.flight.trim().toUpperCase()+' · '+fmt(Date.parse(guest.landing)/dayMs)+', '+guest.hour;
    $('.ticket-top',modal).append(landing);
  }
}
function openView(view,parent=''){
  switch(view){
    case 'menu':return menu();
    case 'arrival': case 'departure':return dates(view,parent);
    case 'spot': case 'ride':return choose(view,parent);
    case 'price':return estimate();
    case 'checkout':return checkOut();
    case 'other':return trucks();
    case 'maps':return maps();
    case 'plan':return showPanel('plan','Детали брони',`<div class="panel-pad">${ticket(true)}<button class="action full" type="button" data-back>К оформлению ${icon('arrow')}</button></div>`,'checkout');
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  const ds=b.dataset;
  if('pick' in ds){
    state.spot=Number(ds.pick);update();
    return;
  }
  if(!modal.open)trigger=b;
  if('photo' in ds)return gallery(Number(ds.photo),modal.open?panel:'');
  if(ds.do)return openView(ds.do);
  if(ds.go)return openView(ds.go);
  if(ds.edit)return openView(ds.edit,panel);
  if('back' in ds)return back();
  if('close' in ds)return close();
  if('reset' in ds){
    state=defaultState();guest={};update();close();
    $('#booking').scrollIntoView({block:'center'});
  }
});
modal.addEventListener('cancel',e=>{e.preventDefault();back()});
modal.addEventListener('click',e=>{if(e.target===modal)close()});
modal.addEventListener('keydown',e=>{
  if(panel==='gallery' && (e.key==='ArrowRight'||e.key==='ArrowLeft')){
    e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
  }
});
const observer=new IntersectionObserver(([entry])=>{
  dock.hidden=entry.isIntersecting;
},{rootMargin:'-30px 0px 0px'});
observer.observe($('.cover'));
renderLots();
update();
MagicUI.init();
})();
