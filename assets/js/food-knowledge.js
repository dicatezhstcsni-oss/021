(function(){
  const DATA = window.FOOD_KNOWLEDGE_DATA || [];
  const META = window.FOOD_KNOWLEDGE_META || {};
  const statusMap = { '可吃':'ok', '少吃':'little', '慎吃':'caution', '不能吃':'no' };
  const statusIcon = { '可吃':'✓', '少吃':'…', '慎吃':'!', '不能吃':'×' };
  const catIcons = {
    '五谷杂粮':'🌽','蔬菜菌类':'🥬','肉类/蛋类':'🥩','水产/海鲜':'🦐','水果':'🍓','坚果类':'🥜','豆/奶制品':'🥛','加工食品':'🍱','调味品':'🧂','补品/草药':'🍯','饮品/零食':'🧋'
  };
  let stage = 'pregnancy';
  let currentCat = '全部';
  let currentStatus = '全部';
  let keyword = '';
  function $(id){ return document.getElementById(id); }
  function cls(s){ return statusMap[s] || 'ok'; }
  function statusOf(f){ return stage === 'lactation' ? f.lactation : f.pregnancy; }
  function stageName(){ return stage === 'lactation' ? '哺乳期' : '孕期'; }
  function ensurePage(){
    const page = $('foodV2Page');
    if(!page) return;
    page.className = 'food-v2-page food-knowledge-page';
    page.innerHTML = `
      <div class="food-knowledge-top">
        <div class="food-knowledge-title-row">
          <button class="food-knowledge-back" id="foodKnowledgeBack" type="button">‹</button>
          <div class="food-knowledge-title">能不能吃</div>
          <button class="food-knowledge-share" type="button" aria-label="分享">↗</button>
        </div>
        <div class="food-knowledge-search"><span>🔍</span><input id="foodKnowledgeSearch" type="text" placeholder="查查什么能吃" autocomplete="off"></div>
      </div>
      <div class="food-knowledge-stage">
        <button class="food-knowledge-stage-btn active" data-stage="pregnancy" type="button">孕期</button>
        <button class="food-knowledge-stage-btn" data-stage="lactation" type="button">哺乳期</button>
      </div>
      <div class="food-knowledge-cats" id="foodKnowledgeCats"></div>
      <div class="food-knowledge-black">
        <div class="food-knowledge-black-head">
          <div class="food-knowledge-black-title">食物黑白榜 <span class="food-knowledge-help">?</span></div>
        </div>
        <div class="food-knowledge-tabs" id="foodKnowledgeStatusTabs"></div>
      </div>
      <div class="food-knowledge-list-wrap">
        <div class="food-knowledge-list-title" id="foodKnowledgeListTitle">大家都关注</div>
        <div class="food-knowledge-count" id="foodKnowledgeCount"></div>
        <div class="food-knowledge-list" id="foodKnowledgeList"></div>
      </div>`;
    const sheet = $('foodV2Sheet');
    if(sheet) sheet.className = 'food-v2-sheet food-knowledge-sheet';
    bindInside();
  }
  function categories(){ return ['全部', ...Array.from(new Set(DATA.map(x=>x.category)))]; }
  function renderCats(){
    const el = $('foodKnowledgeCats'); if(!el) return;
    el.innerHTML = categories().map(c=>`<button class="food-knowledge-cat ${c===currentCat?'active':''}" data-cat="${c}" type="button"><div class="food-knowledge-cat-icon">${c==='全部'?'🍽️':(catIcons[c]||'🍽️')}</div><div>${c}</div></button>`).join('');
    el.querySelectorAll('.food-knowledge-cat').forEach(btn=>btn.onclick=()=>{ currentCat=btn.dataset.cat; currentStatus='全部'; renderAll(); });
  }
  function renderStatusTabs(){
    const el = $('foodKnowledgeStatusTabs'); if(!el) return;
    const tabs = ['全部','可吃','少吃','慎吃','不能吃'];
    el.innerHTML = tabs.map(s=>{
      const c = s==='全部'?'ok':cls(s);
      return `<button class="food-knowledge-status-tab ${c} ${s===currentStatus?'active':''}" data-status="${s}" type="button">${s==='全部'?'全部':s} ›</button>`;
    }).join('');
    el.querySelectorAll('.food-knowledge-status-tab').forEach(btn=>btn.onclick=()=>{ currentStatus=btn.dataset.status; renderAll(); });
  }
  function filtered(){
    return DATA.filter(f=>{
      const st = statusOf(f);
      const matchCat = currentCat==='全部' || f.category===currentCat;
      const matchStatus = currentStatus==='全部' || st===currentStatus;
      const matchKey = !keyword || f.name.includes(keyword) || f.category.includes(keyword) || f.reason.includes(keyword);
      return matchCat && matchStatus && matchKey;
    });
  }
  function renderList(){
    const list=$('foodKnowledgeList'), count=$('foodKnowledgeCount'), title=$('foodKnowledgeListTitle'); if(!list) return;
    const rows = filtered();
    title.textContent = keyword ? `搜索“${keyword}”` : (currentCat==='全部' && currentStatus==='全部' ? '大家都关注' : `${currentCat}${currentStatus==='全部'?'':' · '+currentStatus}`);
    count.textContent = `${stageName()}共收录 ${rows.length} 种｜当前食物库共 ${DATA.length} 种`;
    if(!rows.length){ list.innerHTML = '<div class="food-knowledge-empty">没有找到相关食物，换个关键词试试</div>'; return; }
    list.innerHTML = rows.map((f)=>{
      const st = statusOf(f);
      return `<button class="food-knowledge-item" data-name="${f.name}" type="button">
        <div class="food-knowledge-item-icon">${f.icon || catIcons[f.category] || '🍽️'}</div>
        <div class="food-knowledge-item-main"><div class="food-knowledge-item-name">${f.name}</div><div class="food-knowledge-item-desc">${f.reason}</div></div>
        <div class="food-knowledge-badges"><span class="food-knowledge-badge ${cls(f.pregnancy)}">孕 ${f.pregnancy}</span><span class="food-knowledge-badge ${cls(f.lactation)}">哺 ${f.lactation}</span></div>
      </button>`;
    }).join('');
    list.querySelectorAll('.food-knowledge-item').forEach(btn=>btn.onclick=()=>showDetail(DATA.find(x=>x.name===btn.dataset.name)));
  }

  /* food-knowledge-nutrition-fix-v4：外部新版“能不能吃”真实调用入口的营养滑轨 */
  function injectNutritionStyle(){
    if(document.getElementById('food-knowledge-nutrition-fix-v4')) return;
    const style=document.createElement('style');
    style.id='food-knowledge-nutrition-fix-v4';
    style.textContent=`
      .food-knowledge-sheet{max-height:88vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(255,250,251,.99));backdrop-filter:blur(20px);}
      .food-knowledge-nutrition{margin:14px 0 14px;padding:16px;border-radius:24px;background:linear-gradient(135deg,rgba(232,248,240,.88),rgba(255,240,245,.78));border:1px solid rgba(255,255,255,.78);box-shadow:0 14px 34px rgba(91,142,125,.14);backdrop-filter:blur(18px);}
      .food-knowledge-nutri-top{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:13px;}
      .food-knowledge-nutri-kicker{font-size:12px;color:#5B8E7D;font-weight:900;margin-bottom:4px;}.food-knowledge-nutri-name{font-size:18px;color:#31433c;font-weight:900;}
      .food-knowledge-nutri-tags{display:flex;gap:7px;flex-wrap:wrap;margin-top:7px}.food-knowledge-nutri-tags span{padding:5px 9px;border-radius:999px;background:rgba(255,255,255,.68);font-size:11px;font-weight:800;color:#5B8E7D;border:1px solid rgba(255,255,255,.76);}
      .food-knowledge-gl-badge{padding:8px 10px;border-radius:16px;background:rgba(255,255,255,.72);font-size:12px;font-weight:900;white-space:nowrap;box-shadow:0 4px 12px rgba(91,142,125,.10)}.food-knowledge-gl-badge.low{color:#2E8B57}.food-knowledge-gl-badge.mid{color:#D4A017}.food-knowledge-gl-badge.high{color:#D9534F}
      .food-knowledge-weight-row{display:flex;align-items:center;justify-content:space-between;margin:8px 0 8px;color:#52645d;font-size:13px;font-weight:800}.food-knowledge-weight-value{color:#ff6f96;font-size:15px;}
      .food-knowledge-range{width:100%;accent-color:#ff7aa3;margin:2px 0 13px;}
      .food-knowledge-nutri-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:10px}.food-knowledge-nutri-card{padding:12px;border-radius:18px;background:rgba(255,255,255,.70);box-shadow:0 6px 16px rgba(91,142,125,.09);border:1px solid rgba(255,255,255,.72)}.food-knowledge-nutri-label{font-size:12px;color:#7c8d86;margin-bottom:5px;font-weight:700}.food-knowledge-nutri-num{font-size:18px;color:#2f3f39;font-weight:900;}
      .food-knowledge-rice-card{margin-top:10px;padding:12px 13px;border-radius:18px;background:rgba(255,255,255,.64);display:flex;align-items:center;justify-content:space-between;gap:10px;color:#52645d;font-size:13px;font-weight:800;border:1px solid rgba(255,255,255,.72)}.food-knowledge-rice-card strong{font-size:16px;color:#ff6f96}.food-knowledge-nutri-note{margin-top:9px;font-size:11px;line-height:1.55;color:#7c8d86;}
    `;
    document.head.appendChild(style);
  }
  const nutritionCategoryFixDB = {
    '五谷杂粮': {kcal:118, protein:3.1, fat:1.0, carb:24.8, gi:62}, '蔬菜菌类': {kcal:28, protein:1.8, fat:0.3, carb:5.2, gi:25}, '蔬菜菌菇': {kcal:28, protein:1.8, fat:0.3, carb:5.2, gi:25},
    '肉类/蛋类': {kcal:145, protein:13.0, fat:7.2, carb:4.0, gi:18}, '肉蛋奶豆': {kcal:145, protein:13.0, fat:7.2, carb:4.0, gi:18}, '水产/海鲜': {kcal:105, protein:18.0, fat:3.0, carb:1.0, gi:0}, '水产海鲜': {kcal:105, protein:18.0, fat:3.0, carb:1.0, gi:0},
    '水果': {kcal:66, protein:0.8, fat:0.4, carb:15.0, gi:45}, '水果坚果': {kcal:66, protein:0.8, fat:0.4, carb:15.0, gi:45}, '坚果类': {kcal:560, protein:18.0, fat:48.0, carb:20.0, gi:15},
    '豆/奶制品': {kcal:72, protein:4.8, fat:4.2, carb:4.5, gi:25}, '加工食品': {kcal:180, protein:8.0, fat:10.0, carb:15.0, gi:50}, '加工菜品': {kcal:180, protein:8.0, fat:10.0, carb:15.0, gi:50},
    '调味品': {kcal:80, protein:1.0, fat:0.4, carb:18.0, gi:35}, '补品/草药': {kcal:80, protein:1.0, fat:0.4, carb:18.0, gi:35}, '调味补品': {kcal:80, protein:1.0, fat:0.4, carb:18.0, gi:35}, '饮品/零食': {kcal:95, protein:1.2, fat:2.0, carb:18.0, gi:55}, '饮品零食': {kcal:95, protein:1.2, fat:2.0, carb:18.0, gi:55}
  };
  const nutritionFixDB = {
    '玉米':{kcal:112,protein:4.0,fat:1.2,carb:22.8,gi:52},'大米':{kcal:116,protein:2.6,fat:0.3,carb:25.9,gi:83},'米饭':{kcal:116,protein:2.6,fat:0.3,carb:25.9,gi:83},'小米':{kcal:119,protein:3.5,fat:1.0,carb:24.0,gi:71},'燕麦':{kcal:338,protein:10.1,fat:7.4,carb:61.6,gi:55},'糙米':{kcal:139,protein:2.7,fat:1.0,carb:30.0,gi:55},'红薯':{kcal:86,protein:1.6,fat:0.1,carb:20.1,gi:54},'紫薯':{kcal:82,protein:1.9,fat:0.2,carb:17.6,gi:54},'土豆':{kcal:81,protein:2.6,fat:0.2,carb:17.8,gi:62},'山药':{kcal:57,protein:1.9,fat:0.2,carb:12.4,gi:51},'藜麦':{kcal:120,protein:4.4,fat:1.9,carb:21.3,gi:53},'薏米':{kcal:357,protein:12.8,fat:3.3,carb:69.1,gi:54},'荞麦':{kcal:337,protein:9.3,fat:2.3,carb:66.5,gi:54},
    '苹果':{kcal:53,protein:0.3,fat:0.2,carb:13.7,gi:36},'香蕉':{kcal:93,protein:1.4,fat:0.2,carb:22.0,gi:52},'橙子':{kcal:48,protein:0.8,fat:0.2,carb:11.1,gi:43},'柚子':{kcal:42,protein:0.8,fat:0.1,carb:9.5,gi:25},'猕猴桃':{kcal:61,protein:0.8,fat:0.6,carb:14.5,gi:52},'草莓':{kcal:32,protein:1.0,fat:0.2,carb:7.1,gi:40},'蓝莓':{kcal:57,protein:0.7,fat:0.3,carb:14.5,gi:53},'梨':{kcal:51,protein:0.4,fat:0.1,carb:13.3,gi:36},'桃子':{kcal:42,protein:0.9,fat:0.1,carb:10.1,gi:42},'葡萄':{kcal:45,protein:0.4,fat:0.2,carb:10.3,gi:56},'西瓜':{kcal:31,protein:0.6,fat:0.1,carb:6.8,gi:72},'哈密瓜':{kcal:34,protein:0.5,fat:0.1,carb:7.9,gi:70},'芒果':{kcal:35,protein:0.6,fat:0.2,carb:8.3,gi:51},'菠萝':{kcal:44,protein:0.5,fat:0.1,carb:10.8,gi:59},'榴莲':{kcal:150,protein:2.6,fat:3.3,carb:28.3,gi:49},'山楂':{kcal:95,protein:0.5,fat:0.6,carb:22.1,gi:35},
    '菠菜':{kcal:23,protein:2.6,fat:0.3,carb:4.5,gi:15},'西兰花':{kcal:36,protein:4.1,fat:0.6,carb:4.3,gi:15},'胡萝卜':{kcal:41,protein:1.0,fat:0.2,carb:9.6,gi:39},'番茄':{kcal:15,protein:0.9,fat:0.2,carb:3.3,gi:15},'黄瓜':{kcal:16,protein:0.8,fat:0.2,carb:2.9,gi:15},'冬瓜':{kcal:12,protein:0.4,fat:0.2,carb:2.6,gi:15},'南瓜':{kcal:23,protein:0.7,fat:0.1,carb:5.3,gi:75},'茄子':{kcal:23,protein:1.1,fat:0.2,carb:4.9,gi:15},'芹菜':{kcal:14,protein:0.8,fat:0.1,carb:3.9,gi:15},'苦瓜':{kcal:19,protein:1.0,fat:0.1,carb:4.9,gi:15},'木耳':{kcal:27,protein:1.5,fat:0.2,carb:6.0,gi:15},'香菇':{kcal:26,protein:2.2,fat:0.3,carb:5.2,gi:15},
    '鸡蛋':{kcal:139,protein:13.1,fat:8.6,carb:2.4,gi:0},'鸡肉':{kcal:167,protein:19.3,fat:9.4,carb:1.3,gi:0},'猪肉':{kcal:143,protein:20.3,fat:6.2,carb:1.5,gi:0},'牛肉':{kcal:125,protein:20.2,fat:4.2,carb:2.0,gi:0},'羊肉':{kcal:203,protein:19.0,fat:14.1,carb:0,gi:0},'猪肝':{kcal:129,protein:19.3,fat:3.5,carb:5.0,gi:0},'豆腐':{kcal:84,protein:6.6,fat:5.3,carb:3.4,gi:15},'豆浆':{kcal:31,protein:3.0,fat:1.6,carb:1.2,gi:34},'豆干':{kcal:140,protein:16.2,fat:7.2,carb:5.1,gi:15},'腐竹':{kcal:461,protein:44.6,fat:21.7,carb:22.3,gi:15},'牛奶':{kcal:54,protein:3.0,fat:3.2,carb:3.4,gi:27},'酸奶':{kcal:72,protein:2.5,fat:2.7,carb:9.3,gi:36},'奶酪':{kcal:328,protein:25.7,fat:23.5,carb:3.5,gi:0},
    '三文鱼':{kcal:139,protein:17.2,fat:7.8,carb:0,gi:0},'鲈鱼':{kcal:105,protein:18.6,fat:3.4,carb:0,gi:0},'鲫鱼':{kcal:108,protein:17.1,fat:2.7,carb:3.8,gi:0},'黄花鱼':{kcal:99,protein:17.9,fat:3.0,carb:0,gi:0},'带鱼':{kcal:127,protein:17.7,fat:4.9,carb:3.1,gi:0},'虾':{kcal:93,protein:18.6,fat:0.8,carb:2.8,gi:0},'螃蟹':{kcal:95,protein:13.8,fat:2.3,carb:4.7,gi:0},'贝类':{kcal:61,protein:10.8,fat:0.6,carb:2.8,gi:0},'海带':{kcal:13,protein:1.2,fat:0.1,carb:2.1,gi:15},
    '核桃':{kcal:646,protein:14.9,fat:58.8,carb:19.1,gi:15},'花生':{kcal:567,protein:24.8,fat:44.3,carb:21.7,gi:14},'开心果':{kcal:560,protein:20.6,fat:44.4,carb:27.2,gi:15},'杏仁':{kcal:578,protein:21.3,fat:50.6,carb:19.7,gi:15},
    '咖啡':{kcal:2,protein:0.1,fat:0,carb:0,gi:0},'奶茶':{kcal:65,protein:1.2,fat:2.2,carb:10.0,gi:65},'可乐':{kcal:43,protein:0,fat:0,carb:10.8,gi:63},'果汁':{kcal:45,protein:0.4,fat:0.1,carb:10.8,gi:50},'巧克力':{kcal:546,protein:4.3,fat:31.8,carb:60.0,gi:49},'蛋糕':{kcal:347,protein:7.0,fat:12.9,carb:50.0,gi:70},'蜂蜜':{kcal:321,protein:0.4,fat:0,carb:75.6,gi:58},'红枣':{kcal:125,protein:1.1,fat:0.3,carb:30.5,gi:42}
  };
  function getFixNutrition(f){ return nutritionFixDB[f.name] || nutritionCategoryFixDB[f.category] || {kcal:0,protein:0,fat:0,carb:0,gi:0}; }
  function fixGLInfo(gl){ if(gl < 10) return {cls:'low',txt:'🟢 低升糖'}; if(gl < 20) return {cls:'mid',txt:'🟡 中升糖'}; return {cls:'high',txt:'🔴 高升糖'}; }
  function fmtFix(n,d){ return Number(n||0).toFixed(d==null?1:d); }
  function renderNutritionFix(f){
    const n=getFixNutrition(f); const gl=Math.round((n.gi||0)*(n.carb||0)/100); const info=fixGLInfo(gl);
    return `<div class="food-knowledge-nutrition">
      <div class="food-knowledge-nutri-top"><div><div class="food-knowledge-nutri-kicker">按重量估算营养</div><div class="food-knowledge-nutri-name">${f.name}</div><div class="food-knowledge-nutri-tags"><span>GI指数：${n.gi}</span><span id="foodKnowledgeGLText">GL负荷：${gl}</span></div></div><div class="food-knowledge-gl-badge ${info.cls}" id="foodKnowledgeGLBadge">${info.txt}</div></div>
      <div class="food-knowledge-weight-row"><span>重量滑轨</span><span>当前重量：<b id="foodKnowledgeWeightValue" class="food-knowledge-weight-value">100g</b></span></div>
      <input id="foodKnowledgeWeightSlider" class="food-knowledge-range" type="range" min="50" max="500" step="10" value="100" aria-label="食物重量">
      <div class="food-knowledge-nutri-grid" id="foodKnowledgeNutritionGrid"></div>
      <div class="food-knowledge-rice-card"><span>🍚 米饭换算</span><strong id="foodKnowledgeRiceText">≈ -- 碗米饭</strong></div>
      <div class="food-knowledge-nutri-note">按照160g熟米饭约55.2g碳水估算；营养值为常见食物每100g参考值，实际会因品种、加工和烹调方式变化。</div>
    </div>`;
  }
  function updateNutritionFix(f,weight){
    const n=getFixNutrition(f), ratio=weight/100, kcal=Math.round(n.kcal*ratio), protein=fmtFix(n.protein*ratio), fat=fmtFix(n.fat*ratio), carb=fmtFix(n.carb*ratio), gl=Math.round((n.gi||0)*(n.carb*ratio)/100), rice=fmtFix((n.carb*ratio)/55.2,1), info=fixGLInfo(gl);
    const w=$('foodKnowledgeWeightValue'), grid=$('foodKnowledgeNutritionGrid'), glText=$('foodKnowledgeGLText'), badge=$('foodKnowledgeGLBadge'), riceEl=$('foodKnowledgeRiceText');
    if(w) w.textContent=weight+'g'; if(glText) glText.textContent='GL负荷：'+gl; if(badge){badge.className='food-knowledge-gl-badge '+info.cls; badge.textContent=info.txt;} if(riceEl) riceEl.textContent='≈ '+rice+' 碗米饭';
    if(grid) grid.innerHTML=`<div class="food-knowledge-nutri-card"><div class="food-knowledge-nutri-label">热量</div><div class="food-knowledge-nutri-num">${kcal} kcal</div></div><div class="food-knowledge-nutri-card"><div class="food-knowledge-nutri-label">蛋白质</div><div class="food-knowledge-nutri-num">${protein} g</div></div><div class="food-knowledge-nutri-card"><div class="food-knowledge-nutri-label">脂肪</div><div class="food-knowledge-nutri-num">${fat} g</div></div><div class="food-knowledge-nutri-card"><div class="food-knowledge-nutri-label">碳水</div><div class="food-knowledge-nutri-num">${carb} g</div></div>`;
  }
  function bindNutritionFix(f){ const slider=$('foodKnowledgeWeightSlider'); if(!slider) return; const run=()=>updateNutritionFix(f,Number(slider.value)); slider.oninput=run; run(); }

  function renderAll(){ renderCats(); renderStatusTabs(); renderList(); }
  function showDetail(f){
    if(!f) return;
    injectNutritionStyle();
    const detail = $('foodV2Detail'), mask=$('foodV2Mask'), sheet=$('foodV2Sheet'); if(!detail||!mask||!sheet) return;
    detail.innerHTML = `<div class="food-knowledge-detail-head"><div class="food-knowledge-detail-icon">${f.icon || catIcons[f.category] || '🍽️'}</div><div><div class="food-knowledge-detail-name">${f.name}</div><div class="food-knowledge-detail-cat">${f.category}</div></div></div>
      <div class="food-knowledge-detail-grid">
        <div class="food-knowledge-detail-card ${cls(f.pregnancy)}"><div class="food-knowledge-detail-label">孕期</div><div class="food-knowledge-detail-status">${statusIcon[f.pregnancy]||''} ${f.pregnancy}</div></div>
        <div class="food-knowledge-detail-card ${cls(f.lactation)}"><div class="food-knowledge-detail-label">哺乳期</div><div class="food-knowledge-detail-status">${statusIcon[f.lactation]||''} ${f.lactation}</div></div>
      </div>
      ${renderNutritionFix(f)}
      <div class="food-knowledge-detail-block"><b>判断原因：</b>${f.reason}</div>
      <div class="food-knowledge-detail-block"><b>使用建议：</b>优先选择新鲜、熟透、少油少盐的做法；出现过敏、腹痛、腹泻、血糖异常或医生特殊限制时，以医生建议为准。</div>
      <div class="food-knowledge-source"><b>参考依据：</b>${(META.sources||[]).join('、')}。${META.disclaimer||''}</div>`;
    bindNutritionFix(f);
    mask.classList.add('active'); sheet.classList.add('active');
  }
  function closeDetail(){ $('foodV2Mask')?.classList.remove('active'); $('foodV2Sheet')?.classList.remove('active'); }
  function openFoodKnowledge(e){
    if(e){ e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation&&e.stopImmediatePropagation(); }
    ensurePage(); keyword=''; currentCat='全部'; currentStatus='全部'; stage='pregnancy';
    const page=$('foodV2Page'); if(page){ page.classList.add('active'); page.setAttribute('aria-hidden','false'); }
    renderAll(); return false;
  }
  function closeFoodKnowledge(){ const page=$('foodV2Page'); if(page){ page.classList.remove('active'); page.setAttribute('aria-hidden','true'); } }
  function bindInside(){
    $('foodKnowledgeBack') && ($('foodKnowledgeBack').onclick=closeFoodKnowledge);
    $('foodV2Close') && ($('foodV2Close').onclick=closeDetail);
    $('foodV2Mask') && ($('foodV2Mask').onclick=closeDetail);
    $('foodKnowledgeSearch') && ($('foodKnowledgeSearch').oninput=e=>{ keyword=e.target.value.trim(); currentCat='全部'; currentStatus='全部'; renderAll(); });
    document.querySelectorAll('.food-knowledge-stage-btn').forEach(btn=>btn.onclick=()=>{ stage=btn.dataset.stage; document.querySelectorAll('.food-knowledge-stage-btn').forEach(b=>b.classList.toggle('active',b===btn)); renderAll(); });
  }
  function bindTool(){
    window.openFoodV2 = openFoodKnowledge;
    window.openFoodKnowledge = openFoodKnowledge;
    document.addEventListener('click',function(e){
      const item=e.target.closest && e.target.closest('[data-tool="food"]');
      if(!item) return;
      openFoodKnowledge(e);
    },true);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>{ensurePage();bindTool();}); else {ensurePage();bindTool();}
})();

/* =========================================================
   兜底修复：能不能吃列表项事件代理
   说明：避免列表重新渲染、旧脚本覆盖 onclick 或点击到子元素时详情不弹出。
   ========================================================= */
(function(){
  function activateSheet(){
    var mask = document.getElementById('foodV2Mask');
    var sheet = document.getElementById('foodV2Sheet');
    if(mask) mask.classList.add('active');
    if(sheet) sheet.classList.add('active');
  }
  document.addEventListener('click', function(e){
    var item = e.target && e.target.closest && e.target.closest('.food-knowledge-item, .food-v2-item');
    if(!item) return;
    setTimeout(activateSheet, 0);
  }, false);
  window.forceOpenFoodDetailSheet = activateSheet;
})();
