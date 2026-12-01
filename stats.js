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
  function technologyList(repo){return repo.technologies||Object.keys(repo.languages).map(name=>({name,category:'Lenguajes',sources:[]}));}
  function languageEntries(){const chosen=$('#stats-project').value;const category=$('#stats-tech-category').value;const values=new Map();for(const repo of data.repositories){if(chosen!=='all'&&repo.name!==chosen)continue;for(const technology of technologyList(repo)){if(category!=='all'&&technology.category!==category)continue;const item=values.get(technology.name)||{name:technology.name,category:technology.category,count:0,sources:new Set()};item.count++;for(const source of technology.sources)item.sources.add(source.kind);values.set(item.name,item);}}return [...values.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));}
  function renderLanguages(){
    const entries=languageEntries();const chosen=$('#stats-project').value;const total=chosen==='all'?data.repositories.length:1;const chart=$('#language-chart');chart.replaceChildren();
    if(!entries.length)chart.append(node('p','No hay tecnologías identificadas en esta categoría para el proyecto seleccionado.'));
    entries.forEach((technology,index)=>{const {name,category,count,sources}=technology;const button=node('button',undefined,'language-row');button.type='button';button.setAttribute('aria-pressed',String(selectedLanguage===name));button.setAttribute('aria-label',name+': '+count+' proyectos; filtrar repositorios');button.title=category+' · '+([...sources].join(' y ')||'Código')+' · Presencia en proyectos, no nivel de dominio';const track=node('span',undefined,'language-track');const fill=node('span',undefined,'language-fill');fill.style.width=(count/total*100)+'%';fill.style.setProperty('--bar-color',colors[index%colors.length]);track.append(fill);const label=node('span');label.append(node('span',name),node('small',category,'technology-category'));button.append(label,track,node('span',count+(count===1?' proyecto':' proyectos'),'language-percent'));button.addEventListener('click',()=>{selectedLanguage=selectedLanguage===name?'':name;renderLanguages();renderRepos();});chart.append(button);});
  }
  function renderRepos(){
    const query=$('#stats-search').value.trim().toLocaleLowerCase('es');const sort=$('#stats-sort').value;
    const repos=data.repositories.filter(repo=>(!selectedLanguage||technologyList(repo).some(technology=>technology.name===selectedLanguage))&&repo.name.toLocaleLowerCase('es').includes(query));
    repos.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='stars'?b.stars-a.stars||a.name.localeCompare(b.name):b.updatedAt.localeCompare(a.updatedAt));
    $('#repo-filter-label').textContent=(selectedLanguage?'Tecnología: '+selectedLanguage:'Todas las tecnologías')+' · '+repos.length+(repos.length===1?' repositorio':' repositorios');$('#clear-language').hidden=!selectedLanguage;
    const list=$('#stats-repos');list.replaceChildren();if(!repos.length)list.append(node('p','No hay repositorios con estos filtros.'));
    for(const repo of repos){const item=node('article',undefined,'stats-repo');const link=node('a',repo.name);link.href='https://github.com/AngelJdev/'+encodeURIComponent(repo.name);link.target='_blank';link.rel='noopener noreferrer';item.append(link);if(repo.description)item.append(node('p',repo.description));item.append(node('small',nf.format(repo.stars)+(repo.stars===1?' estrella · Actualizado ':' estrellas · Actualizado ')+new Intl.DateTimeFormat('es-MX',{dateStyle:'medium'}).format(new Date(repo.updatedAt))));const tags=node('div',undefined,'tags');technologyList(repo).forEach(technology=>{const tag=node('span',technology.name);tag.title=technology.category+' · '+(technology.sources.map(s=>s.kind).join(' y ')||'Código');tags.append(tag);});const documentation=technologyList(repo).flatMap(t=>t.sources).find(s=>s.kind.startsWith('Documentación'));if(documentation){const evidence=node('a','Ver documentación del stack');evidence.href=documentation.url;evidence.target='_blank';evidence.rel='noopener noreferrer';evidence.className='stack-evidence';item.append(evidence);};item.append(tags);list.append(item);}
  }
  async function load(){
    $('#stats-state').textContent='Cargando estadísticas de GitHub…';$('#stats-retry').hidden=true;
    try{const response=await fetch(dataUrl,{signal:AbortSignal.timeout(15000),cache:'no-cache'});if(!response.ok)throw Error('Statistics unavailable');const incoming=await response.json();if(![1,2].includes(incoming.schemaVersion)||!Array.isArray(incoming.repositories)||!Array.isArray(incoming.days))throw Error('Unsupported data');data=incoming;months=getMonths(data.days);
      $('#metric-repos').textContent=nf.format(data.repositories.length);$('#metric-stars').textContent=nf.format(data.repositories.reduce((sum,repo)=>sum+repo.stars,0));const select=$('#stats-project');select.replaceChildren();const all=node('option','Todos los repositorios');all.value='all';select.append(all);data.repositories.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(repo=>{const option=node('option',repo.name);option.value=repo.name;select.append(option);});
      $('#stats-state').textContent='Datos de GitHub · '+new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short'}).format(new Date(data.generatedAt));$('#stats-updated').textContent='Actualización diaria. Las tecnologías se identifican en el código propio y la documentación de texto de todos los repositorios públicos, sin forks ni archivados. Se excluyen dependencias y entornos virtuales. Cada tecnología cuenta una vez por proyecto; la documentación puede describir propuestas, sin implicar que estén implementadas ni que todos los componentes sean de autoría individual. La actividad mensual corresponde al calendario global de GitHub.';
      $('#stats-dashboard').hidden=false;renderActivity();renderLanguages();renderRepos();
    }catch(error){$('#stats-state').textContent='No pudimos cargar las estadísticas. Puedes volver a intentar o consultar mi perfil de GitHub.';$('#stats-retry').hidden=false;}
  }
  $('#stats-tech-category').addEventListener('change',renderLanguages);$('#stats-period').addEventListener('change',renderActivity);$('#stats-project').addEventListener('change',renderLanguages);$('#stats-search').addEventListener('input',renderRepos);$('#stats-sort').addEventListener('change',renderRepos);$('#clear-language').addEventListener('click',()=>{selectedLanguage='';renderLanguages();renderRepos();});$('#stats-retry').addEventListener('click',load);load();
})();
