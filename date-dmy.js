/* date-dmy.js — แสดงช่องวันที่ทุกช่อง (input type=date) เป็น dd/mm/yyyy (ค.ศ.) เหมือนกันทุกเครื่อง
   ค่า .value ยังเป็น yyyy-mm-dd เหมือนเดิม → โค้ด/ข้อมูลเดิมไม่กระทบ · พิมพ์ได้ + กดไอคอน 📅 เลือกจากปฏิทิน
   ไม่อยากให้ช่องใดถูกแปลง ใส่ attribute data-no-dmy */
(function(){
  'use strict';
  var proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  var css = document.createElement('style');
  css.textContent = '.dmy-wrap{position:relative;max-width:100%;vertical-align:middle}.dmy-wrap>input[data-dmy]{padding-right:30px!important}'
    + '.dmy-btn{position:absolute;right:4px;top:50%;transform:translateY(-50%);border:none;background:none;cursor:pointer;font-size:14px;line-height:1;padding:2px 4px}'
    + '.dmy-pk{position:absolute;right:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;padding:0}';
  document.head.appendChild(css);
  function valid(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||''); if (!m) return false;
    var y=+m[1], mo=+m[2], d=+m[3], t = new Date(y, mo-1, d);
    return y>=1900 && y<=2200 && t.getFullYear()===y && t.getMonth()===mo-1 && t.getDate()===d;
  }
  function toDmy(iso){ return valid(iso) ? iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4) : ''; }
  function fmtTyped(t){
    var d = String(t).replace(/\D/g,'').slice(0,8), o = d.slice(0,2);
    if (d.length>2) o += '/'+d.slice(2,4); if (d.length>4) o += '/'+d.slice(4);
    return o;
  }
  function enhance(el){
    if (el._dmy || el.hasAttribute('data-no-dmy')) return;
    el._dmy = true;
    var iso = valid(el.value) ? el.value : '';
    var cs = getComputedStyle(el), block = (cs.display==='block' || (el.parentNode && el.parentNode.classList && el.parentNode.classList.contains('field')));
    el.type = 'text'; el.setAttribute('data-dmy','1'); el.setAttribute('placeholder','dd/mm/yyyy'); el.setAttribute('inputmode','numeric'); el.setAttribute('autocomplete','off'); el.maxLength = 10;
    el._iso = iso;
    Object.defineProperty(el, 'value', {
      configurable:true,
      get: function(){ return this._iso || ''; },
      set: function(v){ this._iso = valid(v) ? v : ''; proto.set.call(this, toDmy(this._iso)); }
    });
    proto.set.call(el, toDmy(iso));
    var wrap = document.createElement('span'); wrap.className = 'dmy-wrap'; wrap.style.display = block ? 'block' : 'inline-block';
    el.parentNode.insertBefore(wrap, el); wrap.appendChild(el);
    var btn = document.createElement('button'); btn.type='button'; btn.className='dmy-btn'; btn.tabIndex=-1; btn.textContent='📅'; btn.title='เลือกจากปฏิทิน';
    var pk = document.createElement('input'); pk.type='date'; pk.className='dmy-pk'; pk.tabIndex=-1; pk.setAttribute('aria-hidden','true');
    wrap.appendChild(btn); wrap.appendChild(pk);
    if (el.disabled || el.readOnly) btn.style.display='none';
    el.addEventListener('input', function(){
      var t = fmtTyped(proto.get.call(el)); proto.set.call(el, t);
      var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t), c = m ? m[3]+'-'+m[2]+'-'+m[1] : '';
      el._iso = valid(c) ? c : '';
    });
    el.addEventListener('blur', function(){ proto.set.call(el, toDmy(el._iso)); });   // พิมพ์ไม่ครบ/ผิด → ล้างให้เห็นชัดว่าไม่ถูกบันทึก
    btn.addEventListener('click', function(e){
      e.preventDefault(); e.stopPropagation();
      pk.value = el._iso || '';
      try { pk.showPicker ? pk.showPicker() : pk.click(); } catch(x){ pk.click(); }
    });
    pk.addEventListener('change', function(){
      el.value = pk.value;
      el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true}));
    });
  }
  function scan(root){ (root||document).querySelectorAll('input[type=date]:not([data-dmy]):not(.dmy-pk)').forEach(enhance); }
  var pending = false;
  function sched(){ if (pending) return; pending = true; requestAnimationFrame(function(){ pending = false; scan(); }); }
  function start(){ scan(); new MutationObserver(sched).observe(document.body, {childList:true, subtree:true}); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
