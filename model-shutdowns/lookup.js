function matches(id, query) { return query.length === 0 || query.some(q => q === id); }
const f=document.getElementById('lookup'), field=document.getElementById('models'), result=document.getElementById('status');
const rows=[...document.querySelectorAll('[data-entry-type="model-shutdown"]')];
function render(){
  const query=[...new Set(field.value.toLowerCase().split(/[\s,]+/).filter(Boolean))];
  const found=new Set();
  for(const row of rows){ const id=row.dataset.id; row.hidden=!matches(id,query); if(!row.hidden)found.add(id); }
  const missing=query.filter(q=>!found.has(q));
  result.textContent=found.size+' listed model IDs shown.'+(missing.length?' '+missing.length+' not in this selection; check the official schedule.':'');
}
f.addEventListener('submit',e=>{e.preventDefault();render()});
f.addEventListener('reset',()=>setTimeout(render, 0));
f.hidden=false;render();