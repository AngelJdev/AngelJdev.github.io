(() => {
  'use strict';
  const root = document.querySelector('#estadisticas');
  if (!root) return;
  const $ = selector => root.querySelector(selector);
  const nf = new Intl.NumberFormat('es-MX');
  const monthLabel = new Intl.DateTimeFormat('es-MX', { month:'short',year:'2-digit',timeZone:'UTC' });
  const fullMonth = new Intl.DateTimeFormat('es-MX', { month:'long',year:'numeric',timeZone:'UTC' });
  const dateLabel = new Intl.DateTimeFormat('es-MX', {day:'numeric',month:'short',timeZone:'UTC'});
  const colors = ['#1d5e64','#4d72aa','#7d659e','#7b8d38','#a36b37','#397d68'];
  const dataUrl = 'https://raw.githubusercontent.com/AngelJdev/AngelJdev/main/assets/github-data.json';
  let data, months=[], selectedMonth, selectedLanguage='';
  function node(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
  function getMonths(days){const grouped=new Map();for(const day of days){const key=day.date.slice(0,7);if(!grouped.has(key))grouped.set(key,{key,total:0,days:[]});const month=grouped.get(key);month.total+=day.contributionCount;month.days.push(day);}return [...grouped.values()].sort((a,b)=>a.key.localeCompare(b.key));}
  function renderActivity(){
    const shown=months.slice(-Number($('#stats-period').value));
    if(!shown.some(m=>m.key===selectedMonth))selectedMonth=shown.at(-1)?.key;
    $('#metric-contributions').textContent=nf.format(shown.reduce((sum,m)=>sum+m.total,0));
    $('#metric-days').textContent=nf.format(shown.reduce((sum,m)=>sum+m.days.filter(d=>d.contributionCount>0).length,0));
    const chart=$('#monthly-chart');chart.replaceChildren();chart.style.setProperty('--months',shown.length);
    const maximum=Math.max(1,...shown.map(m=>m.total));
    for(const month of shown){
      const date=new Date(month.key+'-01T12:00:00Z');const label=fullMonth.format(date);
      const bar=node('button',undefined,'month-bar');bar.type='button';bar.setAttribute('aria-pressed',String(month.key===selectedMonth));bar.setAttribute('aria-label',label+': '+nf.format(month.total)+' contribuciones; ver días');bar.title=label+': '+nf.format(month.total)+' contribuciones';
      const track=node('span',undefined,'bar-track');const fill=node('span',undefined,'bar-fill');fill.style.height=(month.total/maximum*100)+'%';track.append(fill);
      bar.append(node('span',nf.format(month.total),'month-value'),track,node('span',monthLabel.format(date),'month-label'));
      bar.addEventListener('click',()=>{selectedMonth=month.key;renderActivity();});chart.append(bar);
    }
    const month=shown.find(m=>m.key===selectedMonth);const days=$('#month-days');days.replaceChildren();
    if(!month){$('#month-summary').textContent='No hay actividad disponible para este período.';return;}
    $('#month-summary').textContent=fullMonth.format(new Date(month.key+'-01T12:00:00Z'))+' · '+nf.format(month.total)+' contribuciones';
    const active=month.days.filter(day=>day.contributionCount>0);
    if(!active.length)days.append(node('span','Sin contribuciones visibles en este mes.'));
    for(const day of active)days.append(node('span',dateLabel.format(new Date(day.date+'T12:00:00Z'))+': '+nf.format(day.contributionCount),'day-chip'));
  }
  function languageEntries(){const chosen=$('#stats-project').value;const values={};for(const repo of data.repositories){if(chosen!=='all'&&repo.name!==chosen)continue;for(const [language,bytes] of Object.entries(repo.languages))values[language]=(values[language]||0)+bytes;}return Object.entries(values).sort((a,b)=>b[1]-a[1]);}
  function renderLanguages(){
    const entries=languageEntries();const total=entries.reduce((sum,[,bytes])=>sum+bytes,0);const chart=$('#language-chart');chart.replaceChildren();
    if(!entries.length)chart.append(node('p','Este repositorio no contiene lenguajes de código detectados por GitHub.'));
    entries.forEach(([language,bytes],index)=>{const percent=total?bytes/total*100:0;const button=node('button',undefined,'language-row');button.type='button';button.setAttribute('aria-pressed',String(selectedLanguage===language));button.setAttribute('aria-label',language+': '+percent.toFixed(1)+'%; filtrar repositorios');button.title=nf.format(bytes)+' bytes de '+language;const track=node('span',undefined,'language-track');const fill=node('span',undefined,'language-fill');fill.style.width=percent+'%';fill.style.setProperty('--bar-color',colors[index%colors.length]);track.append(fill);button.append(node('span',language),track,node('span',percent.toFixed(1)+'%','language-percent'));button.addEventListener('click',()=>{selectedLanguage=selectedLanguage===language?'':language;renderLanguages();renderRepos();});chart.append(button);});
  }
  function renderRepos(){
    const query=$('#stats-search').value.trim().toLocaleLowerCase('es');const sort=$('#stats-sort').value;
    const repos=data.repositories.filter(repo=>(!selectedLanguage||repo.languages[selectedLanguage]>0)&&repo.name.toLocaleLowerCase('es').includes(query));
    repos.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='stars'?b.stars-a.stars||a.name.localeCompare(b.name):b.updatedAt.localeCompare(a.updatedAt));
    $('#repo-filter-label').textContent=(selectedLanguage?'Lenguaje: '+selectedLanguage:'Todos los lenguajes')+' · '+repos.length+' repositorios';$('#clear-language').hidden=!selectedLanguage;
    const list=$('#stats-repos');list.replaceChildren();if(!repos.length)list.append(node('p','No hay repositorios con estos filtros.'));
    for(const repo of repos){const item=node('article',undefined,'stats-repo');const link=node('a',repo.name);link.href='https://github.com/AngelJdev/'+encodeURIComponent(repo.name);link.target='_blank';link.rel='noopener noreferrer';item.append(link);if(repo.description)item.append(node('p',repo.description));item.append(node('small',nf.format(repo.stars)+' estrellas · Actualizado '+new Intl.DateTimeFormat('es-MX',{dateStyle:'medium'}).format(new Date(repo.updatedAt))));const tags=node('div',undefined,'tags');Object.entries(repo.languages).sort((a,b)=>b[1]-a[1]).slice(0,5).forEach(([name])=>tags.append(node('span',name)));item.append(tags);list.append(item);}
  }
  async function load(){
    $('#stats-state').textContent='Cargando estadísticas de GitHub…';$('#stats-retry').hidden=true;
    try{const response=await fetch(dataUrl,{signal:AbortSignal.timeout(15000),cache:'no-cache'});if(!response.ok)throw Error('Statistics unavailable');const incoming=await response.json();if(incoming.schemaVersion!==1||!Array.isArray(incoming.repositories)||!Array.isArray(incoming.days))throw Error('Unsupported data');data=incoming;months=getMonths(data.days);
      $('#metric-repos').textContent=nf.format(data.repositories.length);$('#metric-stars').textContent=nf.format(data.repositories.reduce((sum,repo)=>sum+repo.stars,0));const select=$('#stats-project');select.replaceChildren();const all=node('option','Todos los repositorios');all.value='all';select.append(all);data.repositories.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(repo=>{const option=node('option',repo.name);option.value=repo.name;select.append(option);});
      $('#stats-state').textContent='Datos de GitHub · '+new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short'}).format(new Date(data.generatedAt));$('#stats-updated').textContent='Actualización diaria. Repositorios públicos propios, sin forks ni archivados. La actividad corresponde al calendario global de contribuciones visibles; el filtro de proyecto se aplica a los lenguajes. El período usa meses naturales y puede incluir meses parciales.';
      $('#stats-dashboard').hidden=false;renderActivity();renderLanguages();renderRepos();
    }catch(error){$('#stats-state').textContent='No pudimos cargar las estadísticas. Puedes volver a intentar o consultar mi perfil de GitHub.';$('#stats-retry').hidden=false;}
  }
  $('#stats-period').addEventListener('change',renderActivity);$('#stats-project').addEventListener('change',renderLanguages);$('#stats-search').addEventListener('input',renderRepos);$('#stats-sort').addEventListener('change',renderRepos);$('#clear-language').addEventListener('click',()=>{selectedLanguage='';renderLanguages();renderRepos();});$('#stats-retry').addEventListener('click',load);load();
})();
