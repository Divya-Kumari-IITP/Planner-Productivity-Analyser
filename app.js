/* Planner & Productivity Analyser
   Frontend: browser DOM + JavaScript + Chart.js
   Backend: Supabase Auth + PostgreSQL through Supabase's JavaScript client.
*/
(() => {
  "use strict";

  const CONFIG = window.APP_CONFIG || {};
  const hasSupabaseConfig = CONFIG.SUPABASE_URL?.startsWith("https://") &&
    CONFIG.SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_");
  const supabaseClient = hasSupabaseConfig && window.supabase
    ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_PUBLISHABLE_KEY)
    : null;

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const dateKey = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const today = () => dateKey();
  const minutes = (hours) => Math.round(Number(hours || 0) * 60);
  const hoursText = (mins) => `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2,"0")}m`;
  const safeNumber = (value) => Math.max(0, Number(value) || 0);
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const quotes = [
    ["Great things are done by a series of small things brought together.","Vincent van Gogh"],
    ["It always seems impossible until it's done.","Nelson Mandela"],
    ["The secret of getting ahead is getting started.","Mark Twain"],
    ["You do not rise to the level of your goals. You fall to the level of your systems.","James Clear"],
    ["Well done is better than well said.","Benjamin Franklin"],
    ["Success is the sum of small efforts, repeated day in and day out.","Robert Collier"]
  ];
  const todayQuote = quotes[Math.floor(Date.now() / 86400000) % quotes.length];
  const quoteText = document.getElementById("dashboardQuote");
  const quoteAuthor = document.getElementById("dashboardQuoteAuthor");
  const sidebarQuote = document.getElementById("sidebarQuote");
  if (quoteText) quoteText.firstChild.textContent = todayQuote[0];
  if (quoteAuthor) quoteAuthor.textContent = todayQuote[1];
  if (sidebarQuote) sidebarQuote.textContent = todayQuote[0];

  const defaultSettings = () => ({
    study:480, sleep:480, physical:60, mental:60, screen:180,
    studyDays:6, focus:25, break:5,
    locked:{study:false,sleep:false,physical:false,mental:false}
  });
  const state = {
    user: null, tasks: [], logs: [], sessions: [],
    settings: defaultSettings(),
    charts: {}, calendarMonth:new Date(new Date().getFullYear(),new Date().getMonth(),1), selectedCalendarDate:today(), profileImage:"", profileName:"", authMode:"signin", timer:{active:false,break:false,remaining:1500,total:1500,startedAt:null,interval:null,section:"study"}
  };

  const table = {
    settings:"user_settings", tasks:"tasks", logs:"daily_logs", sessions:"focus_sessions"
  };

  function toast(message) {
    const node=$("#toast"); node.textContent=message; node.classList.add("show");
    window.setTimeout(()=>node.classList.remove("show"),2600);
  }
  function showAuthMessage(message, good=false) {
    const node=$("#authMessage"); node.textContent=message; node.style.color=good?"#548567":"#a04738";
  }
  function dateLabel(date=today()) {
    return new Date(`${date}T12:00:00`).toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  }
  function currentLog() { return state.logs.find(log=>log.log_date===today()) || null; }
  function metricActual(key, log=currentLog()) {
    if (!log) return 0;
    if (key==="study") return safeNumber(log.study_minutes);
    if (key==="sleep") return safeNumber(log.sleep_minutes);
    if (key==="physical") return safeNumber(log.physical_minutes);
    if (key==="mental") return safeNumber(log.mental_minutes);
    return 0;
  }
  function attainment(actual,target) {
    return target>0 ? Math.min(actual/target,1)*100 : 0;
  }
  function combinedScore(log=currentLog()) {
    const completed=state.tasks.filter(t=>t.status==="Completed").length;
    const total=state.tasks.length;
    const taskRate=total?completed/total*100:0;
    return Math.round(.4*attainment(metricActual("study",log),state.settings.study)+
      .25*attainment(metricActual("sleep",log),state.settings.sleep)+
      .15*attainment(metricActual("physical",log),state.settings.physical)+
      .1*attainment(metricActual("mental",log),state.settings.mental)+.1*taskRate);
  }
  function chartDefaults() {
    if (!window.Chart) return;
    Chart.defaults.font.family='-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
    Chart.defaults.color="#73756f";
    Chart.defaults.plugins.legend.labels.usePointStyle=true;
    Chart.defaults.plugins.legend.labels.boxWidth=8;
  }
  function makeChart(key,canvas,config) {
    if (!window.Chart || !canvas) return;
    if (state.charts[key]) state.charts[key].destroy();
    state.charts[key]=new Chart(canvas,config);
  }
  const chartOptions={responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom",labels:{padding:16,font:{size:10}}}}};

  async function loadAll() {
    if (!supabaseClient) {
      showAuthMessage("Add your local Supabase settings to config.local.js to enable sign-in and saved records.");
      return;
    }
    const [settings,tasks,logs,sessions]=await Promise.all([
      supabaseClient.from(table.settings).select("*").maybeSingle(),
      supabaseClient.from(table.tasks).select("*").eq("user_id", state.user.id).order("created_at",{ascending:false}),
      supabaseClient.from(table.logs).select("*").eq("user_id", state.user.id).order("log_date",{ascending:false}).limit(90),
      supabaseClient.from(table.sessions).select("*").eq("user_id", state.user.id).order("created_at",{ascending:false}).limit(200)
    ]);
    for (const result of [settings,tasks,logs,sessions]) if (result.error) throw result.error;
    if(settings.data) state.settings={...state.settings,...{
      study:settings.data.study_target_minutes, sleep:settings.data.sleep_target_minutes,
      physical:settings.data.physical_target_minutes, mental:settings.data.mental_target_minutes,
      screen:settings.data.screen_limit_minutes, studyDays:settings.data.planned_study_days,
      focus:settings.data.focus_minutes, break:settings.data.break_minutes,
      locked:settings.data.locked_targets || state.settings.locked
    }};
    state.tasks=tasks.data||[]; state.logs=logs.data||[]; state.sessions=sessions.data||[];
    renderAll();
  }
  async function saveSettings() {
    const payload={user_id:state.user.id,study_target_minutes:state.settings.study,
      sleep_target_minutes:state.settings.sleep,physical_target_minutes:state.settings.physical,
      mental_target_minutes:state.settings.mental,screen_limit_minutes:state.settings.screen,
      planned_study_days:state.settings.studyDays,focus_minutes:state.settings.focus,
      break_minutes:state.settings.break,locked_targets:state.settings.locked,updated_at:new Date().toISOString()};
    const {error}=await supabaseClient.from(table.settings).upsert(payload,{onConflict:"user_id"});
    if(error) throw error;
  }
  async function saveTask(payload,taskId) {
    const record={...payload,user_id:state.user.id,updated_at:new Date().toISOString()};
    const query=taskId ? supabaseClient.from(table.tasks).update(record).eq("id",taskId).select().single()
      : supabaseClient.from(table.tasks).insert(record).select().single();
    const {data,error}=await query; if(error) throw error;
    const index=state.tasks.findIndex(task=>task.id===data.id);
    if(index>=0) state.tasks[index]=data; else state.tasks.unshift(data);
    renderAll();
  }
  async function updateTaskStatus(taskId,status) {
    const completed_at=status==="Completed"?new Date().toISOString():null;
    const {data,error}=await supabaseClient.from(table.tasks).update({status,completed_at}).eq("id",taskId).select().single();
    if(error) throw error;
    state.tasks=state.tasks.map(task=>task.id===taskId?data:task); renderAll();
  }
  async function deleteTask(taskId) {
    const {error}=await supabaseClient.from(table.tasks).delete().eq("id",taskId);
    if(error) throw error; state.tasks=state.tasks.filter(task=>task.id!==taskId); renderAll();
  }
  async function saveDailyLog(payload) {
    const record={...payload,user_id:state.user.id,log_date:today(),updated_at:new Date().toISOString()};
    const {data,error}=await supabaseClient.from(table.logs).upsert(record,{onConflict:"user_id,log_date"}).select().single();
    if(error) throw error;
    state.logs=state.logs.filter(log=>log.log_date!==today()).concat(data); renderAll();
  }
  async function saveSession(payload) {
    const {data,error}=await supabaseClient.from(table.sessions).insert({...payload,user_id:state.user.id}).select().single();
    if(error) throw error; state.sessions.unshift(data);
  }

  function setView(view) {
    const allowed = ["dashboard", "tasks", "calendar", "habits", "weekly", "settings"];
    if (!allowed.includes(view)) view = "dashboard";
    $$(".view").forEach(node => node.classList.toggle("active-view", node.id === `view-${view}`));
    $$(".nav-link").forEach(node => node.classList.toggle("active", node.dataset.view === view));
    const titles = {
      dashboard: "Your daily overview",
      tasks: "Your tasks",
      calendar: "Calendar",
      habits: "Daily log",
      weekly: "Weekly report",
      settings: "Targets and settings"
    };
    $("#pageTitle").textContent = titles[view];
    $("#sidebar").classList.remove("open");
    if (view === "weekly") renderWeekly();
    if (view === "dashboard") renderDashboard();
    if (view === "calendar") renderCalendar();
  }

  function renderAll() {
    renderHeader(); renderDashboard(); renderTasks(); renderCalendar(); renderLogForm(); renderWeekly(); renderSettings();
  }
  function renderHeader() {
    const email=state.user?.email||"Your account";
    const metadata=state.user?.user_metadata||{};
    state.profileName=state.profileName||metadata.username||metadata.full_name||"";
    try { state.profileImage=state.profileImage||localStorage.getItem(`planner-avatar-${state.user?.id}`)||metadata.avatar_url||""; } catch {}
    $("#userEmail").textContent=state.profileName||email;
    $("#userAvatar").innerHTML=state.profileImage?`<img src="${state.profileImage}" alt="">`:escapeHTML((state.profileName||email)[0].toUpperCase());
    $("#profileAvatar").innerHTML=state.profileImage?`<img src="${state.profileImage}" alt="">`:escapeHTML((state.profileName||email)[0].toUpperCase());
    $("#todayDate").textContent=dateLabel();
    $("#logDateLabel").textContent=dateLabel(); $("#todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long"}).toUpperCase();
    $("#navTaskCount").textContent=state.tasks.filter(t=>t.status!=="Completed").length;
  }
  function setMetric(key,label,unit) {
    const actual=metricActual(key),target=state.settings[key],pct=Math.round(attainment(actual,target));
    $(`#${key}Metric`).textContent=key==="study"||key==="sleep"?hoursText(actual):`${actual}${unit}`;
    $(`#${key}Sub`).textContent=`Target: ${key==="study"||key==="sleep"?hoursText(target):target+unit}`;
    $(`#${key}Pct`).textContent=`${pct}%`; $(`#${key}Bar`).style.width=`${pct}%`;
  }
  function renderDashboard() {
    setMetric("study","Study","m");setMetric("sleep","Sleep","m");setMetric("physical","Physical","m");setMetric("mental","Mental","m");
    const score=combinedScore(); $("#combinedScore").textContent=`${score}%`;
    $("#scoreRing").style.background=`conic-gradient(var(--navy) ${score * 3.6}deg, var(--surface-alt) ${score * 3.6}deg)`;
    const log=currentLog(); const actuals=["study","sleep","physical","mental"].map(k=>metricActual(k,log));
    makeChart("today",$("#todayChart"),{type:"bar",data:{labels:["Study","Sleep","Physical","Mental"],datasets:[
      {label:"Actual",data:actuals,backgroundColor:"#637b68",borderRadius:6},
      {label:"Target",data:["study","sleep","physical","mental"].map(k=>state.settings[k]),backgroundColor:"#bd684e",borderRadius:6}]},
      options:{...chartOptions,scales:{y:{beginAtZero:true,grid:{color:"#e8dfd1"}},x:{grid:{display:false}}}}});
    const tasks=state.tasks.filter(t=>t.status!=="Completed").sort(taskSort).slice(0,4);
    $("#priorityTasks").innerHTML=tasks.length?tasks.map(t=>`<div class="compact-task"><input class="task-check" type="checkbox" data-complete="${t.id}" aria-label="Complete ${escapeHTML(t.title)}"><div class="compact-task-copy"><strong>${escapeHTML(t.title)}</strong><span>${escapeHTML(t.subject||"General")} · ${t.deadline||"No deadline"}</span></div><span class="priority-tag ${t.priority}">${t.priority}</span></div>`).join(""):'<div class="empty-state">No pending tasks. Add one when you are ready.</div>';
  }
  function taskSort(a,b) {
    const priority={High:0,Medium:1,Low:2};
    const aOver=a.deadline<today()&&a.status!=="Completed",bOver=b.deadline<today()&&b.status!=="Completed";
    if(aOver!==bOver)return aOver?-1:1;
    if(a.deadline!==b.deadline)return (a.deadline||"9999").localeCompare(b.deadline||"9999");
    return priority[a.priority]-priority[b.priority];
  }
  function renderTasks() {
    const completed=state.tasks.filter(t=>t.status==="Completed").length;
    const overdue=state.tasks.filter(t=>t.status!=="Completed"&&t.deadline<today()).length;
    $("#taskStats").innerHTML=[["All tasks",state.tasks.length],["Completed",completed],["Open",state.tasks.length-completed],["Overdue",overdue]].map(([l,v])=>`<div class="task-stat"><span>${l}</span><strong>${v}</strong></div>`).join("");
    const search=($("#taskSearch")?.value||"").toLowerCase(),filter=$("#taskFilter")?.value||"all";
    let tasks=state.tasks.filter(t=>(filter==="all"||t.status===filter)&&`${t.title} ${t.subject||""}`.toLowerCase().includes(search));
    if($("#taskSort")?.value==="priority") tasks.sort((a,b)=>({High:0,Medium:1,Low:2}[a.priority]-{High:0,Medium:1,Low:2}[b.priority]));
    else tasks.sort(taskSort);
    $("#taskList").innerHTML=tasks.length?tasks.map(t=>`<div class="task-list-item"><input class="task-check" type="checkbox" data-complete="${t.id}" ${t.status==="Completed"?"checked":""} aria-label="Mark task complete"><div><strong>${escapeHTML(t.title)}</strong><small>${escapeHTML(t.subject||"General")} · Due ${t.deadline||"not set"} · ${t.estimated_minutes? t.estimated_minutes+" min estimate":"No estimate"}</small></div><span class="priority-tag ${t.priority}">${t.priority}</span><div class="task-actions"><button data-edit="${t.id}">Edit</button><button data-delete="${t.id}">Delete</button></div></div>`).join(""):'<div class="empty-state">No tasks match this view. Create a task to begin.</div>';
  }
  function escapeHTML(value) {
    return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }

  function renderCalendar() {
    const month=state.calendarMonth;
    const year=month.getFullYear(), monthIndex=month.getMonth();
    $("#calendarMonthLabel").textContent=month.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    const first=new Date(year,monthIndex,1);
    const start=new Date(year,monthIndex,1-first.getDay());
    const days=Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d;});
    $("#calendarDays").innerHTML=days.map(d=>{
      const key=dateKey(d);
      const dayTasks=state.tasks.filter(t=>t.deadline===key);
      const completed=dayTasks.some(t=>t.status==="Completed");
      const classes=["calendar-day",d.getMonth()!==monthIndex?"muted":"",key===today()?"today":"",key===state.selectedCalendarDate?"selected":""].filter(Boolean).join(" ");
      return `<button type="button" class="${classes}" data-calendar-date="${key}"><span>${d.getDate()}</span><span class="calendar-day-dots">${dayTasks.length?`<i class="calendar-dot ${completed?"done":""}"></i>`:""}</span></button>`;
    }).join("");
    const selected=state.selectedCalendarDate;
    $("#calendarSelectedLabel").textContent=new Date(`${selected}T12:00:00`).toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
    const list=state.tasks.filter(t=>t.deadline===selected).sort(taskSort);
    $("#calendarTaskList").innerHTML=calendarTaskMarkup(list);
    const prev=state.tasks.filter(t=>t.deadline<today()).sort((a,b)=>b.deadline.localeCompare(a.deadline)).slice(0,6);
    const next=state.tasks.filter(t=>t.deadline>=today()&&t.status!=="Completed").sort(taskSort).slice(0,6);
    $("#previousTasks").innerHTML=calendarTaskMarkup(prev);
    $("#upcomingTasks").innerHTML=calendarTaskMarkup(next);
  }
  function calendarTaskMarkup(tasks) {
    return tasks.length?tasks.map(t=>`<div class="calendar-task ${t.status==="Completed"?"completed":""}"><strong>${escapeHTML(t.title)}</strong><small>${escapeHTML(t.subject||"General")} · ${t.deadline} · ${escapeHTML(t.status)}</small>${t.notes?`<p>${escapeHTML(t.notes)}</p>`:""}</div>`).join(""):'<div class="empty-state">Nothing scheduled here yet.</div>';
  }
  function renderProfileDialog() {
    const email=state.user?.email||"";
    const meta=state.user?.user_metadata||{};
    $("#profileName").value=state.profileName||meta.username||meta.full_name||"";
    $("#profileEmailDisplay").textContent=email;
    const image=state.profileImage||"";
    $("#profilePhotoPreview").innerHTML=image?`<img src="${image}" alt="Profile picture">`:escapeHTML((state.profileName||email||"D")[0].toUpperCase());
    $("#profileMessage").textContent="";
  }

  function renderLogForm() {
    const log=currentLog(); const fields={logStudy:log?.study_minutes!=null?log.study_minutes/60:"",logSleep:log?.sleep_minutes!=null?log.sleep_minutes/60:"",
      logPhysical:log?.physical_minutes??"",logMental:log?.mental_minutes??"",logScreen:log?.screen_minutes!=null?log.screen_minutes/60:"",
      logDistractions:log?.distraction_count??"",logNotes:log?.notes??""};
    Object.entries(fields).forEach(([key,value])=>{$(`#${key}`).value=value;});
  }
  function lastSevenDays() {
    return Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));return dateKey(d);});
  }
  function renderWeekly() {
    const days=lastSevenDays(),logs=days.map(day=>state.logs.find(log=>log.log_date===day)).filter(Boolean);
    const studyActual=logs.reduce((sum,l)=>sum+safeNumber(l.study_minutes),0);
    const studyTarget=state.settings.study*logs.length;
    const weeklyPct=studyTarget?Math.min(studyActual/studyTarget,1)*100:0;
    $("#weekRange").textContent=`${dateLabel(days[0])} – ${dateLabel(days[6])}`;
    $("#weeklySummary").innerHTML=[
      ["Logged days",`${logs.length}/7`,"Days with a saved daily record"],
      ["Study time",hoursText(studyActual),`Target ${hoursText(studyTarget)} across logged days`],
      ["Study attainment",`${Math.round(weeklyPct)}%`,"Capped at 100% of target"],
      ["Tasks completed",state.tasks.filter(t=>t.status==="Completed").length,"All-time completed tasks"]
    ].map(([label,value,note])=>`<div class="weekly-card"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`).join("");
    const labels=days.map(d=>new Date(`${d}T12:00:00`).toLocaleDateString(undefined,{weekday:"short"}));
    makeChart("weekly",$("#weeklyChart"),{type:"bar",data:{labels,datasets:[
      {label:"Actual study (min)",data:days.map(d=>safeNumber(state.logs.find(l=>l.log_date===d)?.study_minutes)),backgroundColor:"#637b68",borderRadius:5},
      {label:"Target (min)",data:days.map(d=>state.logs.some(l=>l.log_date===d)?state.settings.study:0),backgroundColor:"#bd684e",borderRadius:5}]},
      options:{...chartOptions,scales:{y:{beginAtZero:true,grid:{color:"#e8dfd1"}},x:{grid:{display:false}}}}});
    const categories=["Study","Sleep","Physical","Mental"],keys=["study","sleep","physical","mental"];
    const ratios=keys.map(k=>{const sum=logs.reduce((a,l)=>a+metricActual(k,l),0),target=state.settings[k]*logs.length;return target?Math.min(sum/target,1)*100:0;});
    makeChart("weeklyActivity",$("#weeklyActivityChart"),{type:"bar",data:{labels:categories,datasets:[{label:"Weekly target completion",data:ratios,backgroundColor:["#637b68","#bd684e","#9eae98","#826044"],borderRadius:6}]},options:{...chartOptions,indexAxis:"y",scales:{x:{min:0,max:100,grid:{color:"#e8dfd1"}},y:{grid:{display:false}}}}});
    const insights=[];
    if(!logs.length) insights.push("No activity has been logged in the last seven days.");
    else {
      const below=logs.filter(l=>safeNumber(l.study_minutes)<state.settings.study).length;
      insights.push(`You recorded activity on ${logs.length} of the last 7 days. ${below} ${below===1?"day was":"days were"} below your study target.`);
      const avg=studyActual/logs.length;
      insights.push(`Your average study time on logged days was ${hoursText(Math.round(avg))}.`);
      const distractionTotal=logs.reduce((a,l)=>a+safeNumber(l.distraction_count),0);
      insights.push(`You recorded ${distractionTotal} ${distractionTotal===1?"distraction":"distractions"} across ${logs.length} ${logs.length===1?"day":"days"}. Compare this over several weeks to look for a pattern.`);
      if(logs.length<7) insights.push(`${7-logs.length} ${7-logs.length===1?"day has":"days have"} no record. Missing data is not treated as zero activity.`);
    }
    $("#weeklyInsights").innerHTML=insights.map(i=>`<div class="insight-item">${escapeHTML(i)}</div>`).join("");
  }
  const targetMeta=[["study","Study time","minutes",720,30],["sleep","Sleep","minutes",600,15],["physical","Physical exercise","minutes",180,5],["mental","Mental exercise","minutes",180,5]];
  function renderSettings() {
    $("#targetControls").innerHTML=targetMeta.map(([key,label,unit,max,step])=>`<div class="target-row"><strong>${label}</strong><input type="range" min="0" max="${max}" step="${step}" value="${state.settings[key]}" data-target-slider="${key}" ${state.settings.locked[key]?"disabled":""}><div class="target-value"><input type="number" min="0" max="${max}" step="${step}" value="${state.settings[key]}" data-target-input="${key}" ${state.settings.locked[key]?"disabled":""}><span>min</span></div><label class="lock-toggle"><input type="checkbox" data-lock="${key}" ${state.settings.locked[key]?"checked":""}> Lock</label></div>`).join("");
    $("#screenLimit").value=state.settings.screen/60;$("#screenLimitValue").textContent=`${state.settings.screen/60}h`;
    $("#studyDays").value=state.settings.studyDays;$("#studyDaysValue").textContent=`${state.settings.studyDays} days`;
    $("#settingsFocus").value=state.settings.focus;$("#focusValue").textContent=`${state.settings.focus} min`;
    $("#settingsBreak").value=state.settings.break;$("#breakValue").textContent=`${state.settings.break} min`;
    $("#focusDuration").value=state.settings.focus;
    $("#breakDuration").value=state.settings.break;
    if (!state.timer.active) {
      timerSet((state.timer.break?state.settings.break:state.settings.focus)*60);
      timerRender();
    }
  }

  function openTask(task=null) {
    $("#taskForm").reset(); $("#taskId").value=task?.id||"";
    $("#taskDialogTitle").textContent=task?"Edit task":"Create a task";
    $("#taskTitle").value=task?.title||"";$("#taskSubject").value=task?.subject||"";
    $("#taskDeadline").value=task?.deadline||today();$("#taskPriority").value=task?.priority||"Medium";
    $("#taskStatus").value=task?.status||"Pending";$("#taskEstimate").value=task?.estimated_minutes??"";
    $("#taskNotes").value=task?.notes||"";$("#taskDialog").showModal();
  }
  async function handleTaskSubmit(event) {
    event.preventDefault();
    const payload={title:$("#taskTitle").value.trim(),subject:$("#taskSubject").value.trim(),
      deadline:$("#taskDeadline").value,priority:$("#taskPriority").value,status:$("#taskStatus").value,
      estimated_minutes:$("#taskEstimate").value?Number($("#taskEstimate").value):null,notes:$("#taskNotes").value.trim()};
    if(!payload.title||!payload.deadline)return;
    try{await saveTask(payload,$("#taskId").value||null);$("#taskDialog").close();toast("Task saved to your account.");}
    catch(error){toast(`Could not save task: ${error.message}`);}
  }
  async function handleLogSubmit(event) {
    event.preventDefault();
    const read=(selector)=>safeNumber($(selector).value);
    const payload={study_minutes:minutes(read("#logStudy")),sleep_minutes:minutes(read("#logSleep")),
      physical_minutes:read("#logPhysical"),mental_minutes:read("#logMental"),screen_minutes:minutes(read("#logScreen")),
      distraction_count:Math.floor(read("#logDistractions")),notes:$("#logNotes").value.trim()};
    if(payload.study_minutes>1440||payload.sleep_minutes>1440||payload.physical_minutes>1440||payload.mental_minutes>1440||payload.screen_minutes>1440){toast("Each duration must be 24 hours or less.");return;}
    try{await saveDailyLog(payload);toast("Daily log saved and synced.");}
    catch(error){toast(`Could not save log: ${error.message}`);}
  }

  function timerSet(seconds) {
    state.timer.remaining=seconds;state.timer.total=seconds;
    $("#timerDisplay").textContent=`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
    $("#timerProgress").style.strokeDashoffset=603*(1-seconds/(state.timer.total||1));
  }
  function timerRender() {
    const t=state.timer;
    $("#timerDisplay").textContent=`${String(Math.floor(t.remaining/60)).padStart(2,"0")}:${String(t.remaining%60).padStart(2,"0")}`;
    $("#timerProgress").style.strokeDashoffset=603*(1-t.remaining/(t.total||1));
    $("#timerMode").textContent=t.break?"BREAK SESSION":"FOCUS SESSION";
    $("#timerStatus").textContent=t.active?(t.break?"BREAK IN PROGRESS":"IN PROGRESS"):(t.break?"BREAK READY":"READY");
    $("#timerStart").textContent=t.active?"Pause":(t.break?"Start break":"Start focus");
  }
  function resetTimer() {
    clearInterval(state.timer.interval);
    state.timer = {
      active:false, break:false,
      remaining:state.settings.focus * 60,
      total:state.settings.focus * 60,
      startedAt:null, interval:null, section:"study"
    };
    if ($("#timerDisplay")) {
      timerSet(state.timer.remaining);
      timerRender();
    }
  }

  async function timerFinish() {
    const t=state.timer;
    clearInterval(t.interval);
    t.active=false;

    if (t.break) {
      t.break=false;
      timerSet(state.settings.focus*60);
      timerRender();
      toast("Break finished. Ready for another focus session.");
      return;
    }

    const elapsed=Math.max(0,t.total-t.remaining);
    if (elapsed>0) {
      try {
        await saveSession({
          session_date:today(),
          section:t.section,
          elapsed_minutes:Math.floor(elapsed/60),
          planned_focus_minutes:t.total/60,
          break_minutes:state.settings.break,
          completed:t.remaining===0,
          distraction_count:0
        });
        const log=currentLog();
        const fieldBySection={study:"study_minutes",physical:"physical_minutes",mental:"mental_minutes"};
        const field=fieldBySection[t.section];
        const payload={
          study_minutes:safeNumber(log?.study_minutes),
          sleep_minutes:safeNumber(log?.sleep_minutes),
          physical_minutes:safeNumber(log?.physical_minutes),
          mental_minutes:safeNumber(log?.mental_minutes),
          screen_minutes:safeNumber(log?.screen_minutes),
          distraction_count:safeNumber(log?.distraction_count),
          notes:log?.notes||""
        };
        payload[field]+=Math.floor(elapsed/60);
        await saveDailyLog(payload);
      } catch(error) {
        toast(`Session could not be saved: ${error.message}`);
      }
    }

    t.break=true;
    timerSet(state.settings.break*60);
    timerRender();
    toast("Focus session finished. Your break is ready.");
  }
  function timerStartPause() {
    const t=state.timer;
    if(t.active){clearInterval(t.interval);t.active=false;timerRender();return;}
    t.active=true;t.startedAt=Date.now();timerRender();
    t.interval=window.setInterval(async()=>{
      t.remaining=Math.max(0,t.remaining-1);timerRender();
      if(t.remaining===0)await timerFinish();
    },1000);
  }

  function bindEvents() {
    const openProfile = () => { if(!state.user){toast("Please sign in to view your profile.");return;} renderProfileDialog(); $("#profileDialog").showModal(); };
    $("#userAvatar")?.addEventListener("click", openProfile);
    $("#profileAvatar")?.addEventListener("click", openProfile);
    $("#signOutBtn")?.addEventListener("click", async () => {
      if(!window.confirm("Sign out of your account?")) return;
      try { const {error}=await supabaseClient.auth.signOut(); if(error) throw error; }
      catch(error){toast(`Could not sign out: ${error.message}`);}
    });
    $("#closeProfileDialog").addEventListener("click",()=>$("#profileDialog").close());
    $("#profileImageInput").addEventListener("change",event=>{
      const file=event.target.files?.[0]; if(!file)return;
      if(file.size>2*1024*1024){$("#profileMessage").textContent="Please choose an image smaller than 2 MB.";event.target.value="";return;}
      if(!["image/jpeg","image/png","image/webp"].includes(file.type)){$("#profileMessage").textContent="Choose a JPG, PNG or WebP image.";return;}
      const reader=new FileReader();
      reader.onload=()=>{state.profileImage=String(reader.result);$("#profilePhotoPreview").innerHTML=`<img src="${state.profileImage}" alt="Profile picture">`;};
      reader.readAsDataURL(file);
    });
    $("#profileForm").addEventListener("submit",async event=>{
      event.preventDefault();
      const username=$("#profileName").value.trim();
      try {
        const {error}=await supabaseClient.auth.updateUser({data:{username,full_name:username}});
        if(error) throw error;
        state.profileName=username;
        try { if(state.profileImage)localStorage.setItem(`planner-avatar-${state.user.id}`,state.profileImage); else localStorage.removeItem(`planner-avatar-${state.user.id}`); }
        catch { $("#profileMessage").textContent="The picture is too large for this browser's local storage. Choose a smaller image."; return; }
        renderHeader(); $("#profileDialog").close(); toast("Profile saved.");
      } catch(error){$("#profileMessage").textContent=`Could not save profile: ${error.message}`;}
    });
    $("#profileSignOut").addEventListener("click",async()=>{
      if(!window.confirm("Sign out of your account?"))return;
      try{const {error}=await supabaseClient.auth.signOut();if(error)throw error;}catch(error){toast(`Could not sign out: ${error.message}`);}
    });
    $("#calendarAddTask").addEventListener("click",()=>{setView("tasks");openTask({deadline:state.selectedCalendarDate});});
    $("#calendarPrev").addEventListener("click",()=>{state.calendarMonth.setMonth(state.calendarMonth.getMonth()-1);renderCalendar();});
    $("#calendarNext").addEventListener("click",()=>{state.calendarMonth.setMonth(state.calendarMonth.getMonth()+1);renderCalendar();});
    $("#calendarDays").addEventListener("click",event=>{
      const button=event.target.closest("[data-calendar-date]");if(!button)return;
      state.selectedCalendarDate=button.dataset.calendarDate;
      state.calendarMonth=new Date(`${state.selectedCalendarDate}T12:00:00`);
      state.calendarMonth.setDate(1);renderCalendar();
    });
    $("#authSwitch").addEventListener("click", event => {
      if (!event.target.closest("#toggleAuth")) return;
      state.authMode = state.authMode === "signin" ? "signup" : "signin";
      $("#authTitle").textContent = state.authMode === "signin" ? "Welcome back" : "Create your account";
      $("#authSubtitle").textContent = state.authMode === "signin"
        ? "Sign in to continue where you left off." : "Create an account to save your tasks and daily records.";
      $("#authSubmit").textContent = state.authMode === "signin" ? "Sign in" : "Create account";
      $("#authSwitch").innerHTML = state.authMode === "signin"
        ? 'New here? <button type="button" id="toggleAuth">Create an account</button>'
        : 'Already registered? <button type="button" id="toggleAuth">Sign in</button>';
      $("#authPassword").setAttribute("autocomplete", state.authMode === "signin" ? "current-password" : "new-password");
      showAuthMessage("");
    });

    $("#authForm").addEventListener("submit", async event => {
      event.preventDefault();
      if (!supabaseClient) {
        showAuthMessage("Setup required: add the Supabase URL and publishable key to config.local.js. See README.md.");
        return;
      }
      const email = $("#authEmail").value.trim();
      const password = $("#authPassword").value;
      $("#authSubmit").disabled = true;
      try {
        const result = state.authMode === "signin"
          ? await supabaseClient.auth.signInWithPassword({ email, password })
          : await supabaseClient.auth.signUp({ email, password });
        if (result.error) throw result.error;
        if (state.authMode === "signup" && !result.data.session) {
          showAuthMessage("Account created. Check your email to confirm, then sign in.", true);
        } else if (result.data.user) {
          await startApp(result.data.user);
        }
      } catch (error) {
        showAuthMessage(error.message);
      } finally {
        $("#authSubmit").disabled = false;
      }
    });

    $$(".nav-link").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
    $$("[data-go]").forEach(button => button.addEventListener("click", () => setView(button.dataset.go)));
    $("#menuToggle").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
    $("#addTaskBtn").addEventListener("click", () => openTask());
    $("#closeTaskDialog").addEventListener("click", () => $("#taskDialog").close());
    $("#taskForm").addEventListener("submit", handleTaskSubmit);
    $("#taskSearch").addEventListener("input", renderTasks);
    $("#taskFilter").addEventListener("change", renderTasks);
    $("#taskSort").addEventListener("change", renderTasks);
    $("#dailyLogForm").addEventListener("submit", handleLogSubmit);

    $("#saveSettingsBtn").addEventListener("click", async () => {
      try { await saveSettings(); toast("Targets saved."); renderAll(); }
      catch (error) { toast(`Could not save settings: ${error.message}`); }
    });
    $("#targetControls").addEventListener("input", event => {
      const key = event.target.dataset.targetSlider || event.target.dataset.targetInput;
      if (!key) return;
      const target = targetMeta.find(([targetKey]) => targetKey === key);
      const max = target ? target[3] : 1440;
      const value = clamp(Number(event.target.value), 0, max);
      state.settings[key] = value;
      const slider = $(`[data-target-slider="${key}"]`);
      const input = $(`[data-target-input="${key}"]`);
      if (slider) slider.value = value;
      if (input) input.value = value;
    });
    $("#targetControls").addEventListener("change", event => {
      const key = event.target.dataset.lock;
      if (key) { state.settings.locked[key] = event.target.checked; renderSettings(); }
    });
    $("#screenLimit").addEventListener("input", event => {
      state.settings.screen = Number(event.target.value) * 60;
      $("#screenLimitValue").textContent = `${event.target.value}h`;
    });
    $("#studyDays").addEventListener("input", event => {
      state.settings.studyDays = Number(event.target.value);
      $("#studyDaysValue").textContent = `${event.target.value} days`;
    });
    $("#settingsFocus").addEventListener("input", event => {
      state.settings.focus = Number(event.target.value);
      $("#focusValue").textContent = `${event.target.value} min`;
      $("#focusDuration").value = state.settings.focus;
      if (!state.timer.active && !state.timer.break) { timerSet(state.settings.focus*60); timerRender(); }
    });
    $("#settingsBreak").addEventListener("input", event => {
      state.settings.break = Number(event.target.value);
      $("#breakValue").textContent = `${event.target.value} min`;
      $("#breakDuration").value = state.settings.break;
      if (!state.timer.active && state.timer.break) { timerSet(state.settings.break*60); timerRender(); }
    });
    $("#timerSection").addEventListener("change", event => { state.timer.section = event.target.value; });
    $("#focusDuration").addEventListener("change", event => {
      state.settings.focus = clamp(Number(event.target.value), 1, 180);
      event.target.value = state.settings.focus;
      $("#settingsFocus").value = state.settings.focus;
      $("#focusValue").textContent = `${state.settings.focus} min`;
      if (!state.timer.active && !state.timer.break) { timerSet(state.settings.focus*60); timerRender(); }
    });
    $("#breakDuration").addEventListener("change", event => {
      state.settings.break = clamp(Number(event.target.value), 1, 60);
      event.target.value = state.settings.break;
      $("#settingsBreak").value = state.settings.break;
      $("#breakValue").textContent = `${state.settings.break} min`;
      if (!state.timer.active && state.timer.break) { timerSet(state.settings.break*60); timerRender(); }
    });
    $("#timerStart").addEventListener("click", timerStartPause);
    $("#timerReset").addEventListener("click", () => {
      clearInterval(state.timer.interval); state.timer.active = false; state.timer.break = false;
      timerSet(state.settings.focus * 60); timerRender();
    });

    document.addEventListener("click", async event => {
      const complete = event.target.closest("[data-complete]");
      if (complete) {
        try { await updateTaskStatus(complete.dataset.complete, complete.checked ? "Completed" : "Pending"); toast("Task updated."); }
        catch (error) { toast(`Could not update task: ${error.message}`); }
        return;
      }
      const edit = event.target.closest("[data-edit]");
      if (edit) { openTask(state.tasks.find(task => task.id === edit.dataset.edit)); return; }
      const del = event.target.closest("[data-delete]");
      if (del && window.confirm("Delete this task?")) {
        try { await deleteTask(del.dataset.delete); toast("Task deleted."); }
        catch (error) { toast(`Could not delete task: ${error.message}`); }
      }
    });
  }

  async function startApp(user) {
    if (state.user?.id !== user.id) {
      state.profileName = "";
      state.profileImage = "";
      state.tasks = [];
      state.logs = [];
      state.sessions = [];
      state.settings = defaultSettings();
      resetTimer();
    }
    state.user=user;$("#authScreen").classList.add("hidden");$("#appShell").classList.remove("hidden");
    renderAll();
    try {
      await loadAll();
      setView("dashboard");
    } catch (error) {
      toast(`Could not load your data: ${error.message}`);
      console.error("Website data load failed:", error);
    }
  }
  async function init() {
    bindEvents();chartDefaults();
    if(!supabaseClient){showAuthMessage("Setup required: create config.local.js from config.example.js. See README.md.");return;}
    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (error) { showAuthMessage(`Could not check your session: ${error.message}`); return; }
    if (session?.user) await startApp(session.user);
    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        state.user = null;
        state.profileName = "";
        state.profileImage = "";
        state.tasks = [];
        state.logs = [];
        state.sessions = [];
        state.settings = defaultSettings();
        resetTimer();
        $("#appShell").classList.add("hidden");
        $("#authScreen").classList.remove("hidden");
      } else if (session?.user && (!state.user || state.user.id !== session.user.id)) {
        startApp(session.user);
      }
    });
  }
  document.addEventListener("DOMContentLoaded",init);
})();
