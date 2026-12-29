'use strict';
// All day numbers and times are local to Kazan, even when the visitor is abroad.
const dayMs = 86400000;
const kazanNow = () => Date.now() + 3 * 3600000;
const today = () => Math.floor(kazanNow() / dayMs);
const dayDate = d => new Date(d * dayMs);
const stamp = d => dayDate(d).toISOString().slice(0,10);
const Months = 'Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ');
const MonthsShort = 'янв фев мар апр мая июн июл авг сен окт ноя дек'.split(' ');
const fullFormat = new Intl.DateTimeFormat('ru-RU',{dateStyle:'full',timeZone:'UTC'});
const fmt = (d, year = false) => {
  const date = dayDate(d);
  return `${date.getUTCDate()} ${MonthsShort[date.getUTCMonth()]}${year?' '+date.getUTCFullYear():''}`;
};
const roubles = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+'\u00a0₽';
function period(n) {
  const last = n % 10, tens = n % 100;
  const unit = tens >= 11 && tens <= 14 ? 'дней' : last === 1 ? 'день' : last >= 2 && last <= 4 ? 'дня' : 'дней';
  return `${n} ${unit}`;
}
const minuteOf = t => t ? Number(t.slice(0,2))*60 + Number(t.slice(3,5)) : NaN;
const when = (d,time) => d*dayMs + minuteOf(time)*60000;
function checkPeriod(s){
  if (s.finish === null) return 'Выберите день выезда';
  const start = when(s.start,s.inTime), end = when(s.finish,s.outTime);
  if (!Number.isFinite(start+end)) return 'Укажите время заезда и выезда';
  if (start < kazanNow()) return 'Укажите будущее время заезда';
  if (start > kazanNow()+730*dayMs) return 'Выберите заезд в ближайшие два года';
  if (start >= end) return 'Выезд должен быть позже заезда';
  if (end-start > 366*dayMs) return 'Максимальный срок стоянки — 366 суток';
  return '';
}

// Based on Date Picker Compact by Emirhan Albayrak (21st.dev).
// https://21st.dev/@emiralbayrak038/components/date-picker-compact
// Vanilla adaptation: Monday-first grid, future presets, local times, keyboard navigation.
function DatePickerCompact(host, initial, target, estimate, onApply) {
  const draft = {start:initial.start,finish:initial.finish,inTime:initial.inTime,outTime:initial.outTime};
  const firstDay = today(), lastDay = firstDay + 730;
  const monthOf = d => {
    const dt = dayDate(d);
    return dt.getUTCFullYear()*12 + dt.getUTCMonth();
  };
  const monthStart = m => Date.UTC(Math.floor(m/12),m%12,1)/dayMs;
  let active=target, focused=draft[target], view=monthOf(focused), hover=null;
  const limit = () => active==='start' ? lastDay : Math.min(lastDay+366,draft.start+366);
  const el = selector => host.querySelector(selector);
  host.innerHTML = `<div class="cal-page">
    <div class="cal-pair">${['start','finish'].map((key,i)=>`
      <div class="cal-part">
        <button type="button" data-part="${key}"><small>${i?'Выезд':'Заезд'}</small><b></b></button>
        <label><span class="sr">Время ${i?'выезда':'заезда'} в Казани</span><input type="time" step="60" data-time="${i?'outTime':'inTime'}" value="${draft[i?'outTime':'inTime']}"></label>
      </div>`).join('')}</div>
    <div class="cal-caption"><button type="button" class="icon-btn month-left" aria-label="Предыдущий месяц">${icon('prev')}</button>
      <strong aria-live="polite"></strong>
      <button type="button" class="icon-btn month-right" aria-label="Следующий месяц">${icon('next')}</button></div>
    <div class="weekdays" aria-hidden="true">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<span>${d}</span>`).join('')}</div>
    <div class="calendar" role="group" aria-label="Дни месяца"></div>
    <div class="presets" role="group" aria-label="Срок с выбранной даты заезда">${[3,7,14].map(days=>`<button type="button" data-duration="${days}">${period(days)}</button>`).join('')}</div>
    <div class="cal-detail"><span>Время Казани</span><span>Заезд и выезд входят в цену</span></div></div>
    <div class="dialog-foot cal-total"><div aria-live="polite"></div><button class="action apply" type="button">Готово ${icon('check')}</button></div>`;
  const grid=el('.calendar'), total=el('.cal-total div'), apply=el('.apply');
  function paintSummary(){
    const error=checkPeriod(draft);
    apply.disabled=!!error;
    total.classList.toggle('cal-error',!!error && draft.finish!==null);
    total.innerHTML=error||`<b>${roubles(estimate(draft))}</b><span>за ${period(draft.finish-draft.start+1)}</span>`;
    host.querySelectorAll('[data-duration]').forEach(b=>b.setAttribute('aria-pressed',draft.finish!==null&&draft.finish-draft.start+1===Number(b.dataset.duration)));
  }
  function paintBand(){
    const preview=hover!==null && active==='finish' ? hover : draft.finish;
    const lo=preview===null ? draft.start : Math.min(draft.start,preview);
    const hi=preview===null ? draft.start : Math.max(draft.start,preview);
    for(const b of grid.children){
      const d=Number(b.dataset.day), inRange=d>=lo && d<=hi;
      b.classList.toggle('band',inRange && hi!==lo);
      b.classList.toggle('begin',d===lo);
      b.classList.toggle('end',d===hi);
      b.classList.toggle('dot',d===lo || d===hi);
      b.classList.toggle('preview',d===hover && d!==draft.start && active==='finish');
      b.setAttribute('aria-pressed',d===draft.start || d===draft.finish);
    }
  }
  function render(direction=0, focus=false){
    hover=null;
    for(const b of host.querySelectorAll('[data-part]')){
      const key=b.dataset.part;
      b.setAttribute('aria-pressed',active===key);
      b.parentElement.classList.toggle('active',active===key);
      b.querySelector('b').textContent=draft[key]===null ? 'Выбрать' : fmt(draft[key]);
      b.querySelector('b').title=draft[key]===null ? '' : fmt(draft[key],true);
    }
    const minMonth=monthOf(firstDay), maxMonth=monthOf(limit());
    view=Math.max(minMonth, Math.min(view,maxMonth));
    el('.month-left').disabled=view<=minMonth;
    el('.month-right').disabled=view>=maxMonth;
    el('.cal-caption strong').textContent=Months[view%12]+' '+Math.floor(view/12);
    const first=monthStart(view), offset=(dayDate(first).getUTCDay()+6)%7;
    const days=Array.from({length:42},(_,i)=>first-offset+i);
    if(!days.includes(focused)||focused<firstDay||focused>limit())focused=Math.max(first,firstDay);
    grid.innerHTML=days.map(d=>`<button class="day${monthOf(d)!==view?' outside':''}" type="button" data-day="${d}" tabindex="${d===focused?0:-1}"
      aria-label="${fullFormat.format(dayDate(d))}" ${d===firstDay?'aria-current="date"':''} ${d<firstDay||d>limit()?'disabled':''}><span>${dayDate(d).getUTCDate()}</span></button>`).join('');
    paintBand();
    paintSummary();
    if(direction && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      grid.animate([{opacity:.3,transform:`translateX(${Math.sign(direction)*12}px)`},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'});
    if(focus)grid.querySelector('[tabindex="0"]').focus({preventScroll:true});
  }
  function showDay(d,focus=false){
    const was=view;
    focused=Math.max(firstDay,Math.min(d,limit()));
    view=monthOf(focused);
    render(view-was,focus);
  }
  function select(d,keyboard){
    if(active==='start'||d<draft.start){
      draft.start=d;
      draft.finish=null;
      active='finish';
      if(d===firstDay && when(d,draft.inTime)<kazanNow()){
        const next=Math.ceil((kazanNow()%dayMs+60000)/900000)*15;
        if(next<1440) {
          draft.inTime=String(Math.floor(next/60)).padStart(2,'0')+':'+String(next%60).padStart(2,'0');
          el('[data-time=inTime]').value=draft.inTime;
        }
      }
    } else {
      draft.finish=d;
      active='start';
    }
    // Keep an adjacent month's last visible days stationary for quick range selection.
    if(d>lastDay && active==='start') showDay(draft.start,keyboard);
    else { focused=d; render(0,keyboard); }
  }
  el('.month-left').onclick=()=>showDay(monthStart(view-1));
  el('.month-right').onclick=()=>showDay(monthStart(view+1));
  host.querySelectorAll('[data-time]').forEach(input=>input.oninput=()=>{
    draft[input.dataset.time]=input.value;
    paintSummary();
  });
  host.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{
    active=b.dataset.part;
    showDay(draft[active]??draft.start);
  });
  host.querySelectorAll('[data-duration]').forEach(b=>b.onclick=()=>{
    draft.finish=draft.start+Number(b.dataset.duration)-1;
    active='start';
    showDay(draft.start);
  });
  grid.onclick=e=>{
    const b=e.target.closest('[data-day]');
    if(b&&!b.disabled)select(Number(b.dataset.day),e.detail===0);
  };
  grid.onpointerover=e=>{
    const b=e.target.closest('[data-day]');
    if(e.pointerType==='mouse' && active==='finish' && draft.finish===null){
      hover=b&&!b.disabled ? Number(b.dataset.day) : null;
      paintBand();
    }
  };
  grid.onpointerleave=()=>{hover=null;paintBand()};
  grid.onkeydown=e=>{
    const b=e.target.closest('[data-day]');
    if (!b) return;
    const d=Number(b.dataset.day), weekday=(dayDate(d).getUTCDay()+6)%7;
    const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday};
    const delta=e.key==='PageUp'?-1:e.key==='PageDown'?1:0;
    if(delta||Object.hasOwn(shifts,e.key)){
      e.preventDefault();
      const m=monthOf(d)+delta;
      showDay(delta?Math.min(monthStart(m)+dayDate(d).getUTCDate()-1,monthStart(m+1)-1):d+shifts[e.key],true);
    }
  };
  apply.onclick=()=>{if(!checkPeriod(draft))onApply(draft)};
  render();
}

// Flight Ticket by Ravi Katiyar, https://21st.dev/@ravikatiyar162/components/flight-ticket
// The itinerary, itemized list and solid ticket stub show the parking estimate.
function FlightTicket({s,space,ride,days,total,editable=false,summary=false}){
  const edit=(key,caption,visible)=>editable ?
    `<button type="button" class="ticket-edit" data-edit="${key}" aria-label="${visible} · изменить ${caption}">${visible} ${icon('edit')}</button>` : visible;
  const entry=(cost,name,detail)=>`<div class="t-item"><div>${name}<small>${detail}</small></div><b>${cost}</b></div>`;
  return `<article class="ticket" aria-label="Расчёт стоимости парковки">
    <div class="ticket-top">
      <div class="t-head"><span>${icon('plane')}</span><div><small>АЭРО24 · Казань</small>${edit('arrival','даты и время',period(days))}</div></div>
      <div class="itinerary">
        <div><small>Заезд</small><strong>${s.inTime}</strong><time datetime="${stamp(s.start)}">${fmt(s.start,true)}</time></div>
        <span>${icon('plane')}</span>
        <div><small>Выезд</small><strong>${s.outTime}</strong><time datetime="${stamp(s.finish)}">${fmt(s.finish,true)}</time></div>
      </div>
      ${entry(roubles(days*space.rate),edit('spot','парковку',space.title),roubles(space.rate)+' × '+period(days))}
      ${entry(ride.price?roubles(ride.price):editable?'':'0 ₽',edit('ride','трансфер',!s.ride&&editable?'Добавить трансфер':'Трансфер'),!s.ride&&editable?'От 600 ₽ за группу':ride.title)}
      ${summary&&s.ride?`<div class="t-detail">Пассажиров · ${s.people}</div>`:''}
    </div>
    <div class="rip"><span></span></div>
    <div class="stub"><div><b>Итого</b><strong>${roubles(total)}</strong></div><p>${icon('wallet')}Наличными на КПП при въезде</p></div>
  </article>`;
}
