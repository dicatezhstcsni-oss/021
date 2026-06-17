(function(){
  const STORE_KEY='maternal_home_tools_enabled_v1';
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const cfg=window.APP_CONFIG||{tools:[],modules:{}};
  function saved(){try{return JSON.parse(localStorage.getItem(STORE_KEY)||'{}')}catch(e){return {}}}
  function persist(map){localStorage.setItem(STORE_KEY,JSON.stringify(map));}
  function isEnabled(tool,map=saved()){return Object.prototype.hasOwnProperty.call(map,tool.id)?!!map[tool.id]:tool.enabled!==false}
  function safe(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}

  function iconHTML(tool){
    const icon=tool.icon||'';
    if(/\.(svg|png|jpg|jpeg|webp|gif)(\?.*)?$/i.test(icon)) return `<img class="pastel3d-icon-img" src="${safe(icon)}" alt="${safe(tool.label||'')}" loading="lazy">`;
    return safe(icon);
  }
  function renderTools(){
    const grid=$('#homeToolsGrid')||$('.tools-section .tools-grid'); if(!grid||!cfg.tools)return;
    const map=saved();
    grid.innerHTML=cfg.tools.filter(t=>isEnabled(t,map)).map(t=>`<div class="tool-item" data-tool="${safe(t.id)}" data-home-action="${safe(t.action||'tool')}" id="${t.id==='panorama'?'shandongGuideEntry':''}"><div class="tool-icon">${iconHTML(t)}</div><span class="tool-label">${safe(t.label)}</span></div>`).join('');
  }
  function openEditor(){
    let mask=$('.tool-editor-mask'), panel=$('.tool-editor');
    if(!mask){
      document.body.insertAdjacentHTML('beforeend',`<div class="tool-editor-mask"></div><div class="tool-editor"><div class="tool-editor-head"><div><div class="tool-editor-title">编辑全能工具</div><div class="tool-editor-subtitle">打开/关闭模块后，首页工具栏会自动更新</div></div><button class="tool-editor-close" type="button">×</button></div><div class="tool-editor-list"></div></div>`);
      mask=$('.tool-editor-mask'); panel=$('.tool-editor');
      mask.onclick=closeEditor; $('.tool-editor-close').onclick=closeEditor;
    }
    const map=saved(); const list=$('.tool-editor-list',panel);
    list.innerHTML=cfg.tools.map(t=>`<div class="tool-editor-item"><div class="tool-editor-icon">${iconHTML(t)}</div><div class="tool-editor-name">${safe(t.label)}</div><button class="tool-switch ${isEnabled(t,map)?'active':''}" data-id="${safe(t.id)}" type="button" aria-label="切换${safe(t.label)}"></button></div>`).join('');
    list.querySelectorAll('.tool-switch').forEach(btn=>btn.onclick=function(){const m=saved(); m[this.dataset.id]=!this.classList.contains('active'); persist(m); this.classList.toggle('active',m[this.dataset.id]); renderTools();});
    mask.classList.add('active'); panel.classList.add('active');
  }
  function closeEditor(){ $('.tool-editor-mask')?.classList.remove('active'); $('.tool-editor')?.classList.remove('active'); }


  function glucoseLevel(type,value){
    const v=Number(value);
    const isFast=type.includes('空腹')||type.includes('凌晨');
    const isOne=type.includes('1小时');
    let normal, high;
    if(isFast){ normal=5.3; high=7.0; }
    else if(isOne){ normal=7.8; high=10.0; }
    else { normal=6.7; high=8.5; }
    if(v < 3.9) return {label:'偏低', cls:'low', text:'血糖偏低，请及时补充适量碳水并关注不适症状。'};
    if(v < normal) return {label:'正常', cls:'ok', text:'本次血糖在推荐范围内，继续保持规律饮食和餐后轻运动。'};
    if(v < high) return {label:'偏高', cls:'warn', text:'本次血糖偏高，建议减少精制碳水，餐后散步15-20分钟，并观察连续趋势。'};
    return {label:'异常', cls:'danger', text:'本次血糖明显偏高，如连续异常或伴有不适，建议咨询医生。'};
  }
  function ensureGlucoseSheet(){
    let mask=$('.glucose-sheet-mask'), panel=$('.glucose-sheet');
    if(!mask){
      document.body.insertAdjacentHTML('beforeend',`<div class="glucose-sheet-mask"></div><div class="glucose-sheet"><div class="glucose-head"><button class="glucose-back" type="button">‹</button><div><div class="glucose-title">记录血糖</div><div class="glucose-time" id="glucoseTimeText"></div></div><button class="glucose-close" type="button">×</button></div><div class="glucose-body"></div></div>`);
      mask=$('.glucose-sheet-mask'); panel=$('.glucose-sheet');
      mask.onclick=closeGlucoseSheet; $('.glucose-close').onclick=closeGlucoseSheet; $('.glucose-back').onclick=closeGlucoseSheet;
    }
    return {mask,panel};
  }
  const GLUCOSE_STORE_KEY='maternal_glucose_records_v2';
  const GLUCOSE_TYPES=['凌晨','空腹','早餐后1小时','早餐后2小时','午餐前','午餐后1小时','午餐后2小时','晚餐前','晚餐后1小时','晚餐后2小时','睡前'];
  function glucoseRecords(){try{return JSON.parse(localStorage.getItem(GLUCOSE_STORE_KEY)||'[]')}catch(e){return []}}
  function saveGlucoseRecord(record){const arr=glucoseRecords(); arr.push(record); localStorage.setItem(GLUCOSE_STORE_KEY,JSON.stringify(arr.slice(-60)));}
  function deleteGlucoseRecord(index){const arr=glucoseRecords(); if(index>=0&&index<arr.length){arr.splice(index,1); localStorage.setItem(GLUCOSE_STORE_KEY,JSON.stringify(arr));}}
  function typeStandardText(type){
    if(type.includes('空腹')||type.includes('凌晨')) return '参考：空腹＜5.3 mmol/L';
    if(type.includes('1小时')) return '参考：餐后1小时＜7.8 mmol/L';
    if(type.includes('前')||type.includes('睡前')) return '参考：餐前/睡前建议遵医嘱观察趋势';
    return '参考：餐后2小时＜6.7 mmol/L';
  }
  function renderGlucoseRecords(panel){
    const box=$('#glucoseRecordsList',panel); if(!box) return;
    const records=glucoseRecords();
    if(!records.length){ box.innerHTML='<div class="glucose-empty-record">暂无保存记录，保存后可在这里删除。</div>'; return; }
    box.innerHTML=records.map((r,i)=>({r,i})).slice(-5).reverse().map(({r,i})=>`<div class="glucose-record-item"><div><b>${safe(r.type||'血糖')}</b><span>${safe(r.timeText||'刚刚')} · ${Number(r.value||0).toFixed(1)} mmol/L</span></div><button type="button" class="glucose-delete" data-index="${i}">删除</button></div>`).join('');
    $$('.glucose-delete',box).forEach(btn=>btn.onclick=function(){ deleteGlucoseRecord(Number(this.dataset.index)); drawGlucoseChart(panel); renderGlucoseRecords(panel); });
  }
  function drawGlucoseChart(panel){
    const svg=$('#glucoseCurveSvg',panel); if(!svg) return;
    const records=glucoseRecords();
    const demo=[
      {type:'空腹',value:4.9,time:'前5次'},{type:'早餐后2小时',value:6.4,time:'前4次'},
      {type:'午餐后2小时',value:7.1,time:'前3次'},{type:'晚餐后2小时',value:6.8,time:'前2次'},
      {type:'空腹',value:5.1,time:'上次'}
    ];
    const data=(records.length?records.slice(-7):demo).map((r,i)=>({value:Number(r.value),type:r.type||'',time:r.timeText||r.time||`第${i+1}次`}));
    const w=320,h=142,pad=24,min=3,max=12;
    const x=i=>pad+(w-pad*2)*(data.length===1?0.5:i/(data.length-1));
    const y=v=>h-pad-(Math.max(min,Math.min(max,v))-min)/(max-min)*(h-pad*2);
    const pts=data.map((d,i)=>`${x(i)},${y(d.value)}`).join(' ');
    const area=`${pad},${h-pad} ${pts} ${w-pad},${h-pad}`;
    const circles=data.map((d,i)=>`<circle cx="${x(i)}" cy="${y(d.value)}" r="4.5" class="glucose-dot"></circle><text x="${x(i)}" y="${y(d.value)-9}" text-anchor="middle" class="glucose-chart-value">${d.value.toFixed(1)}</text>`).join('');
    svg.innerHTML=`<defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff9fb3" stop-opacity=".28"/><stop offset="100%" stop-color="#ff9fb3" stop-opacity="0"/></linearGradient></defs><line x1="${pad}" y1="${y(5.3)}" x2="${w-pad}" y2="${y(5.3)}" class="glucose-chart-line-ok"></line><line x1="${pad}" y1="${y(7.8)}" x2="${w-pad}" y2="${y(7.8)}" class="glucose-chart-line-warn"></line><polyline points="${area}" fill="url(#gArea)"></polyline><polyline points="${pts}" class="glucose-chart-poly"></polyline>${circles}<text x="${pad}" y="${h-6}" class="glucose-chart-axis">近${data.length}次记录</text><text x="${w-pad}" y="${h-6}" text-anchor="end" class="glucose-chart-axis">mmol/L</text>`;
    const latest=data[data.length-1];
    const summary=$('#glucoseCurveSummary',panel);
    if(summary) summary.textContent=records.length?`最新：${latest.type} ${latest.value.toFixed(1)} mmol/L，已记录 ${records.length} 条。`:'暂无正式记录，曲线先展示示例趋势，保存后自动更新。';
  }
  function openGlucoseSheet(){
    const {mask,panel}=ensureGlucoseSheet();
    const now=new Date();
    const timeText=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    $('#glucoseTimeText',panel).textContent=timeText;
    $('.glucose-body',panel).innerHTML=`
      <div class="glucose-section-title">测量时段</div>
      <div class="glucose-type-card glucose-select-card">
        <label class="glucose-select-label" for="glucoseTypeSelect">测量时段</label>
        <div class="glucose-select-wrap">
          <select id="glucoseTypeSelect" class="glucose-type-select">
            <option value="" disabled selected>请选择测量时段</option>
            ${GLUCOSE_TYPES.map(x=>`<option value="${x}">${x}</option>`).join('')}
          </select>
        </div>
        <div class="glucose-standard-hint" id="glucoseStandardText">请选择测量时段后显示参考范围</div>
      </div>
      <div class="glucose-value-card">
        <div class="glucose-status ok" id="glucoseStatus">正常</div>
        <div class="glucose-value"><b id="glucoseValue">6.0</b><span>mmol/L</span></div>
        <input class="glucose-range" id="glucoseRange" type="range" min="3" max="15" step="0.1" value="6.0">
        <div class="glucose-scale"><span>3</span><span>6</span><span>9</span><span>12</span><span>15</span></div>
      </div>
      <div class="glucose-curve-card">
        <div class="glucose-curve-head"><div><b>血糖曲线</b><span id="glucoseCurveSummary">保存后自动更新趋势</span></div><em>近7次</em></div>
        <svg id="glucoseCurveSvg" class="glucose-curve-svg" viewBox="0 0 320 142" preserveAspectRatio="none"></svg>
        <div class="glucose-legend"><span><i class="ok"></i>空腹参考线</span><span><i class="warn"></i>餐后参考线</span></div>
      </div>
      <div class="glucose-course-grid">
        <button class="glucose-course-card" type="button"><strong>控糖运动</strong><span>预留课程/外链入口</span></button>
        <button class="glucose-course-card" type="button"><strong>控糖视频</strong><span>预留视频/课程入口</span></button>
      </div>
      <div class="glucose-records-card">
        <div class="glucose-records-head"><b>已保存记录</b><span>可删除误保存内容</span></div>
        <div id="glucoseRecordsList"></div>
      </div>
      <div class="glucose-advice" id="glucoseAdvice">本次血糖在推荐范围内，继续保持规律饮食和餐后轻运动。</div>
      <button class="glucose-save" type="button">保存</button>`;
    const range=$('#glucoseRange',panel), value=$('#glucoseValue',panel), status=$('#glucoseStatus',panel), advice=$('#glucoseAdvice',panel);
    function activeType(){return $('#glucoseTypeSelect',panel)?.value||''}
    function update(){
      const type=activeType();
      const r=glucoseLevel(type,range.value);
      value.textContent=Number(range.value).toFixed(1);
      $('#glucoseStandardText',panel).textContent=type?typeStandardText(type):'请选择测量时段后显示参考范围';
      status.textContent=r.label; status.className='glucose-status '+r.cls; advice.textContent=r.text;
    }
    range.addEventListener('input',update);
    $('#glucoseTypeSelect',panel)?.addEventListener('change',update);
    $('.glucose-save',panel).onclick=function(){
      if(!activeType()){ alert('请先选择测量时段'); return; }
      saveGlucoseRecord({type:activeType(),value:Number(range.value),time:Date.now(),timeText});
      drawGlucoseChart(panel);
      renderGlucoseRecords(panel);
      this.textContent='已保存'; setTimeout(()=>{this.textContent='保存'; closeGlucoseSheet();},650);
    };
    update(); drawGlucoseChart(panel); renderGlucoseRecords(panel); mask.classList.add('active'); panel.classList.add('active');
  }
  function closeGlucoseSheet(){ $('.glucose-sheet-mask')?.classList.remove('active'); $('.glucose-sheet')?.classList.remove('active'); }

  function moduleEmoji(id){ return id==='expert-course'?'👩‍⚕️':id==='encyclopedia'?'📚':id==='treasure-tips'?'🎒':'💡'; }
  function ensureModuleSheet(){
    let mask=$('.module-sheet-mask'), panel=$('.module-sheet');
    if(!mask){
      document.body.insertAdjacentHTML('beforeend',`<div class="module-sheet-mask"></div><div class="module-sheet"><div class="module-sheet-head"><div><div class="module-sheet-title"></div><div class="module-sheet-subtitle"></div></div><button class="module-sheet-close" type="button">×</button></div><div class="module-sheet-body"></div></div>`);
      mask=$('.module-sheet-mask'); panel=$('.module-sheet');
      mask.onclick=closeModule; $('.module-sheet-close').onclick=closeModule;
    }
    return {mask,panel};
  }
  function openModule(id){
    const mod=cfg.modules&&cfg.modules[id]; if(!mod) return false;
    const {mask,panel}=ensureModuleSheet();
    panel.classList.remove('treasure-detail-mode');
    $('.module-sheet-title',panel).textContent=mod.title||''; $('.module-sheet-subtitle',panel).textContent=mod.subtitle||'';
    if(id==='treasure-tips') renderTreasureModule(panel,mod); else renderSimpleModule(panel,mod,id);
    mask.classList.add('active'); panel.classList.add('active'); return true;
  }
  function renderSimpleModule(panel,mod,id){
    const fallback=moduleEmoji(id);
    const cover=mod.cover?`<div class="module-cover"><img src="${safe(mod.cover)}" onerror="this.remove();this.parentElement.textContent='${fallback}'"></div>`:`<div class="module-cover">${fallback}</div>`;
    const video=mod.video?`<div class="module-video-placeholder">视频预留位：${safe(mod.video)}<br>后期把课程视频放到 assets/media/，并在 app-config.js 中修改 video 路径。</div>`:'';
    const items=(mod.items||[]).map(it=>`<div class="module-item"><div class="module-item-top"><div class="module-item-title">${safe(it.title)}</div><div class="module-item-tag">${safe(it.tag||'内容')}</div></div><div class="module-item-desc">${safe(it.desc||'')}</div></div>`).join('');
    $('.module-sheet-body',panel).innerHTML=cover+video+items+`<div class="module-edit-note">维护提示：本模块内容来自 <b>assets/js/app-config.js</b>。图片、视频建议统一放在 <b>assets/media/</b> 文件夹。</div>`;
  }
  function renderTreasureModule(panel,mod){
    panel.classList.remove('treasure-detail-mode');
    const stages=mod.stages||[];
    const resources=mod.resources||[];
    const defaultStage=stages[0]?.id||'all';
    const stageTabs=stages.map((s,i)=>`<button class="treasure-stage ${i===0?'active':''}" type="button" data-stage="${safe(s.id)}">${safe(s.label)}</button>`).join('');
    const hero=`<div class="treasure-hero"><div class="treasure-hero-badge">孕产资源导航中心</div><h3>孕产百宝锦囊</h3><p>把官方入口、医院服务、APP、小程序、线下地址和使用教程整理成可点击的资源说明书。</p><div class="treasure-search"><span>🔎</span><input id="treasureSearchInput" type="search" placeholder="搜索：建档、B超、唐筛、无创DNA、分娩、疫苗"></div></div>`;
    const cards=`<div class="treasure-quick-row">${(mod.quickCards||[]).map(c=>`<div class="treasure-quick-card"><div>${safe(c.icon||'✨')}</div><b>${safe(c.title)}</b><span>${safe(c.desc)}</span></div>`).join('')}</div>`;
    const guide=`<div class="treasure-template-tip"><b>统一详情模板</b><span>每个工具均包含：是什么、解决问题、核心功能、适用人群、使用教程、注意事项、推荐理由、可点击官方入口，并预留视频插入位。</span></div>`;
    const tabs=`<div class="treasure-stage-tabs">${stageTabs}</div>`;
    const list=`<div class="treasure-resource-list" id="treasureResourceList"></div>`;
    $('.module-sheet-body',panel).innerHTML=hero+cards+guide+tabs+list+`<div class="module-edit-note">维护提示：新增资源请继续在 <b>assets/js/app-config.js</b> 的 <b>treasure-tips.resources</b> 中补充，页面会自动生成。</div>`;
    function draw(){
      const active=$('.treasure-stage.active',panel)?.dataset.stage||defaultStage;
      const q=($('#treasureSearchInput',panel)?.value||'').trim().toLowerCase();
      const filtered=resources.filter(r=>{
        const inStage=active==='all'||(r.stages||[]).includes(active);
        const text=[r.name,r.intro,r.type,r.scene,r.what?.background,r.what?.services,(r.problems||[]).join(' '),(r.features||[]).map(f=>Object.values(f).join(' ')).join(' '),(r.keywords||[]).join(' ')].join(' ').toLowerCase();
        return inStage && (!q || text.includes(q));
      });
      $('#treasureResourceList',panel).innerHTML=filtered.length?filtered.map((r,i)=>resourceCard(r,i)).join(''):`<div class="module-item"><div class="module-item-title">没有匹配结果</div><div class="module-item-desc">可以换一个关键词，例如“挂号、建档、B超、唐筛、无创DNA、疫苗、黄疸”。</div></div>`;
      $$('.treasure-view-btn',panel).forEach(btn=>btn.onclick=function(){ const idx=Number(this.dataset.index); const item=filtered[idx]; if(item) renderTreasureDetail(panel,mod,item); });
    }
    $$('.treasure-stage',panel).forEach(btn=>btn.onclick=function(){ $$('.treasure-stage',panel).forEach(b=>b.classList.remove('active')); this.classList.add('active'); draw(); });
    $('#treasureSearchInput',panel)?.addEventListener('input',draw);
    draw();
  }
  function resourceCard(r,i){
    const tags=[r.type,r.scene].filter(Boolean).map(t=>`<span>${safe(t)}</span>`).join('');
    const topFeatures=(r.features||[]).slice(0,3).map(f=>`<li><b>${safe(f.name)}</b>：${safe(f.intro)}</li>`).join('');
    const stars='★'.repeat(Math.max(1,Math.min(5,Number(r.rating||5))));
    return `<article class="treasure-resource-card"><div class="treasure-card-head"><div class="treasure-card-icon">${safe(r.icon||'📌')}</div><div><h4>${safe(r.name)}</h4><div class="treasure-card-intro">${safe(r.intro||'')}</div><div class="treasure-tags">${tags}</div></div></div><ul>${topFeatures}</ul><div class="treasure-card-foot"><span>推荐指数：${stars}</span><button class="treasure-open treasure-view-btn" type="button" data-index="${i}">查看完整介绍</button></div></article>`;
  }
  function yesNo(v){return v===true?'是':v===false?'否':safe(v||'待补充')}
  function section(title,html){return `<section class="treasure-detail-section"><h3>${title}</h3>${html}</section>`}
  function isClickableUrl(v){return typeof v==='string' && /^(https?:\/\/|tel:|mailto:)/i.test(v.trim())}
  function officialLinkRows(entry){
    const pairs=[['官网',entry.website],['APP下载/官方页',entry.app],['微信小程序入口',entry.miniProgram],['公众号入口',entry.wechat],['客服电话',entry.phone]];
    const rows=pairs.filter(([,v])=>isClickableUrl(v)).map(([k,v])=>`<a class="treasure-link-row" href="${safe(v.trim())}" target="_blank" rel="noopener"><b>${safe(k)}</b><span>${safe(v.trim())}</span><em>打开</em></a>`).join('');
    return rows||`<div class="treasure-empty-links">暂无可点击官方链接。后期在 <b>assets/js/app-config.js</b> 的 entry 字段填写 https:// 开头的网址后，会自动显示为按钮。</div>`;
  }
  function treasureVideoSlot(r){
    const video=r.video||'';
    const id=(r.name||'resource').replace(/[^a-zA-Z0-9\u4e00-\u9fa5]+/g,'-').replace(/^-|-$/g,'');
    if(isClickableUrl(video)) return `<section class="treasure-video-slot"><div class="treasure-video-head"><b>▶ 视频讲解</b><span>已接入视频链接</span></div><div class="treasure-video-frame"><iframe src="${safe(video)}" title="${safe(r.name||'视频讲解')}" loading="lazy" allowfullscreen></iframe></div></section>`;
    if(/\.(mp4|webm|ogg)(\?.*)?$/i.test(video)) return `<section class="treasure-video-slot"><div class="treasure-video-head"><b>▶ 视频讲解</b><span>已接入本地视频</span></div><video class="treasure-video-player" src="${safe(video)}" controls preload="metadata"></video></section>`;
    return `<section class="treasure-video-slot treasure-video-empty"><div class="treasure-video-head"><b>▶ 视频插入位</b><span>每个工具预留</span></div><p>后期可放：官方使用教程、医院路线讲解、孕妇课堂短视频、APP操作录屏。</p><code>建议路径：assets/media/treasure-videos/${safe(id)}.mp4</code></section>`;
  }
  function renderTreasureDetail(panel,mod,r){
    panel.classList.add('treasure-detail-mode');
    $('.module-sheet-title',panel).textContent=r.name||'百宝锦囊详情';
    $('.module-sheet-subtitle',panel).textContent=r.intro||'';
    const what=r.what||{};
    const problems=(r.problems||[]).map(p=>`<span>✓ ${safe(p)}</span>`).join('');
    const features=(r.features||[]).map(f=>`<div class="treasure-feature-card"><div><b>${safe(f.name)}</b><em>${safe(f.stage||'全阶段')}</em></div><p>${safe(f.intro||'')}</p><footer>推荐指数：${'★'.repeat(Math.max(1,Math.min(5,Number(f.rating||5))))}</footer></div>`).join('');
    const people=(r.people||[]).map(p=>`<span>${safe(p)}</span>`).join('');
    const steps=(r.steps||[]).map((s,i)=>`<li><b>${i+1}</b><span>${safe(s)}</span></li>`).join('');
    const notes=(r.notes||[]).map(n=>`<li>${safe(n)}</li>`).join('');
    const reasons=(r.reasons||[]).map(n=>`<li>${safe(n)}</li>`).join('');
    const entry=r.entry||{};
    const entryRows=officialLinkRows(entry);
    $('.module-sheet-body',panel).innerHTML=`
      <button class="treasure-back" type="button">← 返回百宝锦囊</button>
      <div class="treasure-detail-hero"><div class="treasure-detail-icon">${safe(r.icon||'📌')}</div><h2>${safe(r.name)}</h2><p>${safe(r.intro||'')}</p></div>
      ${treasureVideoSlot(r)}
      ${section('这个工具是什么',`<div class="treasure-info-grid"><div><b>官方背景</b><span>${safe(what.background||'待补充')}</span></div><div><b>服务内容</b><span>${safe(what.services||'待补充')}</span></div><div><b>是否免费</b><span>${yesNo(what.free)}</span></div><div><b>是否需要预约</b><span>${yesNo(what.needAppointment)}</span></div><div><b>使用条件</b><span>${safe(what.conditions||'无特殊条件')}</span></div></div>`)}
      ${section('能解决什么问题',`<div class="treasure-problem-tags">${problems}</div>`)}
      ${section('核心功能',`<div class="treasure-feature-grid">${features}</div>`)}
      ${section('适用人群',`<div class="treasure-people-tags">${people}</div>`)}
      ${section('使用教程',`<ol class="treasure-steps">${steps}</ol>`)}
      ${section('注意事项',`<ul class="treasure-note-list">${notes}</ul>`)}
      ${section('推荐理由',`<ul class="treasure-note-list">${reasons}</ul>`)}
      ${section('官方入口',`<div class="treasure-link-list">${entryRows}</div>`)}
    `;
    $('.treasure-back',panel).onclick=function(){renderTreasureModule(panel,mod)};
  }
  function closeModule(){ $('.module-sheet-mask')?.classList.remove('active'); $('.module-sheet')?.classList.remove('active'); }
  function routeTool(el){
    const id=el.dataset.tool;
    if(el.dataset.homeAction==='module'){ openModule(id); return; }
    if(id==='glucose'){ openGlucoseSheet(); return; }
    if(id==='panorama'){ if(typeof window.openShandongGuide==='function') window.openShandongGuide(); else document.dispatchEvent(new CustomEvent('open-panorama-guide')); return; }
    if(id==='bag'){
      if(typeof window.openBagPage==='function') { window.openBagPage(); return; }
      document.dispatchEvent(new CustomEvent('open-maternity-bag'));
      return;
    }
    const old=document.querySelector(`.tools-grid:not(#homeToolsGrid) [data-tool="${CSS.escape(id)}"]`);
    if(old&&old!==el){ old.click(); return; }
    const tabMap={weight:'weight',kick:'kick',music:'music',checkup:'checkup'};
    if(tabMap[id]) document.querySelector(`.tab-btn[data-tab="${tabMap[id]}"]`)?.click();
  }
  function bind(){
    renderTools();
    $('#toolEditBtn')?.addEventListener('click',openEditor);
    document.addEventListener('click',function(e){const item=e.target.closest&&e.target.closest('#homeToolsGrid .tool-item'); if(!item)return; e.preventDefault(); e.stopPropagation(); routeTool(item);},true);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',bind); else bind();
})();
