import { newId } from '../utils/helpers.js';

const shell = (title, accent, body, script = '') => `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  :root{--accent:${accent};--navy:#0A1F44;--ink:#0B0B0F;--silver:#8A9099;--bg:#F5F7FA}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
    background:var(--bg);color:var(--ink);min-height:100vh;padding:24px}
  .wrap{max-width:760px;margin:0 auto}
  header{display:flex;align-items:center;gap:14px;margin-bottom:24px}
  .logo{width:46px;height:46px;border-radius:13px;background:linear-gradient(135deg,var(--accent),var(--navy));
    display:grid;place-items:center;color:#fff;font-weight:700;font-size:20px;box-shadow:0 8px 20px rgba(10,31,68,.25)}
  h1{font-size:22px;letter-spacing:-.4px}
  .sub{color:var(--silver);font-size:13px}
  .card{background:#fff;border-radius:18px;padding:22px;box-shadow:0 10px 30px rgba(10,31,68,.07);
    border:1px solid #eef1f6;margin-bottom:16px}
  button{font:inherit;cursor:pointer;border:none;border-radius:12px}
  .btn{background:var(--navy);color:#fff;padding:12px 18px;font-weight:600}
  .btn:active{transform:scale(.98)}
  @media (prefers-color-scheme: dark){
    :root{--bg:#0A1428;--ink:#E6EAF0}
    body{background:var(--bg)} .card{background:#0E1B33;border-color:#1d2c4a;color:#E6EAF0}
  }
</style></head><body><div class="wrap">
<header><div class="logo">${title[0]}</div><div><h1>${title}</h1><div class="sub">Mini app dentro de Zentrix App Hub</div></div></header>
${body}
</div><script>${script}</script></body></html>`;

export const demoApps = (testerVisibleUserId) => [
  {
    id: newId('app'),
    slug: 'zentrix-notas',
    name: 'Zentrix Notas',
    description: 'Toma notas rápidas con guardado automático. Productividad minimalista.',
    category: 'Productividad',
    status: 'stable',
    featured: true,
    sort_order: 1,
    html: shell(
      'Zentrix Notas',
      '#1E5BFF',
      `<div class="card"><textarea id="n" placeholder="Escribe aquí tus notas..." style="width:100%;min-height:280px;border:none;outline:none;resize:vertical;font:inherit;background:transparent;color:inherit;line-height:1.6"></textarea></div>
       <div class="sub" id="s">Guardado automático activado.</div>`,
      `const n=document.getElementById('n'),s=document.getElementById('s');
       n.value=localStorage.getItem('zx-notas')||'';
       n.addEventListener('input',()=>{localStorage.setItem('zx-notas',n.value);s.textContent='Guardado '+new Date().toLocaleTimeString()});`
    ),
  },
  {
    id: newId('app'),
    slug: 'calculadora-pro',
    name: 'Calculadora Pro',
    description: 'Calculadora elegante para operaciones del día a día.',
    category: 'Herramientas',
    status: 'stable',
    featured: false,
    sort_order: 2,
    html: shell(
      'Calculadora Pro',
      '#00B894',
      `<div class="card" style="max-width:340px;margin:0 auto">
        <div id="d" style="text-align:right;font-size:38px;font-weight:600;padding:8px 6px 18px;min-height:54px;word-break:break-all">0</div>
        <div id="k" style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px"></div>
      </div>`,
      `const d=document.getElementById('d'),k=document.getElementById('k');let e='';
       const keys=['C','±','%','÷','7','8','9','×','4','5','6','-','1','2','3','+','0','.','='];
       keys.forEach(t=>{const b=document.createElement('button');b.textContent=t;
         b.style.padding='18px 0';b.style.fontSize='18px';
         const op=['÷','×','-','+','='].includes(t);
         b.style.background=op?'#0A1F44':'#eef1f6';b.style.color=op?'#fff':'#0B0B0F';
         b.onclick=()=>{try{
           if(t==='C'){e='';}
           else if(t==='='){e=String(eval(e.replace(/÷/g,'/').replace(/×/g,'*'))||'');}
           else if(t==='±'){e=e&&e[0]==='-'?e.slice(1):'-'+e;}
           else if(t==='%'){e=String(parseFloat(e||'0')/100);}
           else{e+=t;}
           d.textContent=e||'0';
         }catch{d.textContent='Error';e='';}};
         k.appendChild(b);});`
    ),
  },
  {
    id: newId('app'),
    slug: 'panel-ventas',
    name: 'Panel de Ventas',
    description: 'Tablero con indicadores clave y tendencia mensual de ventas.',
    category: 'Negocio',
    status: 'stable',
    featured: true,
    sort_order: 3,
    html: shell(
      'Panel de Ventas',
      '#6C5CE7',
      `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin-bottom:18px">
         ${[['Ventas','$ 482K','+12%'],['Pedidos','1,294','+5%'],['Ticket','$ 372','+3%'],['Clientes','318','+9%']]
           .map(([t,v,d])=>`<div class="card" style="margin:0"><div class="sub">${t}</div>
             <div style="font-size:26px;font-weight:700;margin-top:6px">${v}</div>
             <div style="color:#00B894;font-size:13px;font-weight:600">${d}</div></div>`).join('')}
       </div>
       <div class="card"><div class="sub" style="margin-bottom:14px">Tendencia mensual</div>
         <div id="bars" style="display:flex;align-items:flex-end;gap:10px;height:160px"></div></div>`,
      `const data=[40,65,52,78,60,90,72,84];const bars=document.getElementById('bars');
       data.forEach(v=>{const b=document.createElement('div');b.style.flex='1';
         b.style.height=v+'%';b.style.borderRadius='8px 8px 2px 2px';
         b.style.background='linear-gradient(180deg,#6C5CE7,#0A1F44)';bars.appendChild(b);});`
    ),
  },
  {
    id: newId('app'),
    slug: 'clima-zentrix',
    name: 'Clima Zentrix (Beta)',
    description: 'Pronóstico del clima — versión beta sólo para testers autorizados.',
    category: 'Utilidades',
    status: 'beta',
    featured: false,
    sort_order: 4,
    allowed_users: testerVisibleUserId ? [testerVisibleUserId] : [],
    html: shell(
      'Clima Zentrix',
      '#0984E3',
      `<div class="card" style="text-align:center">
         <div style="font-size:64px">⛅</div>
         <div style="font-size:46px;font-weight:700">24°</div>
         <div class="sub">Parcialmente nublado · Ciudad de México</div>
         <div style="display:flex;justify-content:space-around;margin-top:20px">
           ${['Lun 22°','Mar 25°','Mié 23°','Jue 21°'].map(d=>`<div class="sub">${d}</div>`).join('')}
         </div>
       </div>
       <div class="sub" style="text-align:center">🧪 Build beta · funcionalidad de demostración</div>`
    ),
  },
];
