const API = "/api";
let language = "en";
let currentPage = "dashboard";

const labels = {
  dashboard: ["Dashboard","ផ្ទាំងគ្រប់គ្រង"],
  orders: ["Orders & Sales","ការកុម្ម៉ង់ និងការលក់"],
  menu: ["Menu","មុខម្ហូប"],
  purchases: ["Purchases","ការទិញចូល"],
  inventory: ["Inventory","ស្តុកទំនិញ"],
  partners: ["Partners","ដៃគូសហការ"],
  events: ["Events & Catering","កម្មវិធី និង Catering"],
  payments: ["Payments","ការទូទាត់"],
  employees: ["Employees","បុគ្គលិក"],
  reports: ["Reports","របាយការណ៍"]
};

const configs = {
  menu: { title:["Menu Items","មុខម្ហូប"], endpoint:"menu", fields:[
    ["name","Item name","ឈ្មោះមុខម្ហូប","text",true],["description","Description","ការពិពណ៌នា","text"],["price","Price ($)","តម្លៃ ($)","number",true],["category_id","Category ID","លេខប្រភេទ","number"],["is_available","Available (1/0)","មានលក់ (1/0)","number"]
  ], columns:["id","name","price","is_available"] },
  partners: { title:["Business Partners","ដៃគូអាជីវកម្ម"], endpoint:"partners", fields:[
    ["organization_name","Organization name","ឈ្មោះស្ថាប័ន","text",true],["partner_type","Partner type","ប្រភេទដៃគូ","select",true,["school","company","bank","organization","other"]],["contact_person","Contact person","អ្នកទំនាក់ទំនង","text"],["phone","Phone","លេខទូរស័ព្ទ","text"],["email","Email","អ៊ីមែល","email"],["address","Address","អាសយដ្ឋាន","text"],["agreed_price_note","Agreed prices / terms","តម្លៃ និងលក្ខខណ្ឌ","text"]
  ], columns:["id","organization_name","partner_type","contact_person","phone","email"] },
  inventory: { title:["Inventory","ស្តុកទំនិញ"], endpoint:"inventory", fields:[
    ["name","Ingredient name","ឈ្មោះគ្រឿងផ្សំ","text",true],["unit","Unit (kg, pcs, L)","ឯកតា (kg, pcs, L)","text",true],["quantity","Quantity","បរិមាណ","number",true],["reorder_level","Low stock level","កម្រិតស្តុកទាប","number"]
  ], columns:["id","name","unit","quantity","reorder_level"] },
  employees: { title:["Employees","បុគ្គលិក"], endpoint:"employees", fields:[
    ["full_name","Full name","ឈ្មោះពេញ","text",true],["phone","Phone","លេខទូរស័ព្ទ","text"],["job_title","Job title","តួនាទី","text",true],["salary","Salary","ប្រាក់ខែ","number"],["employment_status","Status","ស្ថានភាព","select",true,["active","inactive"]]
  ], columns:["id","full_name","phone","job_title","salary","employment_status"] },
  events: { title:["Events & Catering","កម្មវិធី និង Catering"], endpoint:"events", fields:[
    ["customer_name","Customer name","ឈ្មោះអតិថិជន","text",true],["phone","Phone","លេខទូរស័ព្ទ","text"],["event_type","Event type","ប្រភេទកម្មវិធី","text",true],["service_type","Service type","ប្រភេទសេវាកម្ម","select",true,["food_delivery","full_catering","buffet","custom"]],["event_date","Event date","កាលបរិច្ឆេទ","date",true],["event_time","Event time","ម៉ោង","time"],["location","Location","ទីតាំង","text",true],["guest_count","Guest count","ចំនួនភ្ញៀវ","number",true],["package_name","Package","កញ្ចប់ម្ហូប","text"],["total_amount","Total amount","តម្លៃសរុប","number"],["deposit_amount","Deposit","ប្រាក់កក់","number"],["status","Status","ស្ថានភាព","select",true,["requested","quoted","confirmed","preparing","completed","cancelled"]],["notes","Notes","កំណត់ចំណាំ","text"]
  ], columns:["id","customer_name","event_type","service_type","event_date","guest_count","total_amount","status"] },
  expenses: { title:["Expenses","ចំណាយ"], endpoint:"expenses", fields:[
    ["title","Expense title","ចំណងជើងចំណាយ","text",true],["category","Category","ប្រភេទ","text"],["amount","Amount ($)","ចំនួនទឹកប្រាក់ ($)","number",true],["expense_date","Date","កាលបរិច្ឆេទ","date",true],["note","Note","កំណត់ចំណាំ","text"]
  ], columns:["id","title","category","amount","expense_date"] }
};

const money = n => "$" + Number(n || 0).toFixed(2);
const t = (en, km) => language === "en" ? en : km;

// Escape user data before putting it into innerHTML (prevents XSS)
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
class Safe { constructor(html) { this.html = html; } }

async function api(path, options={}) {
  const response = await fetch(API + path, {
    headers: {"Content-Type":"application/json"},
    ...options
  });
  let data = null;
  try { data = await response.json(); } catch (_) {}
  if (!response.ok) throw new Error((data && data.message) || `Request failed (${response.status})`);
  return data;
}

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

function setLanguage() {
  document.documentElement.lang = language;
  document.querySelectorAll("[data-en]").forEach(el => el.textContent = el.dataset[language]);
  document.getElementById("languageToggle").textContent = language === "en" ? "ខ្មែរ" : "English";
  document.getElementById("pageTitle").textContent = labels[currentPage][language === "en" ? 0 : 1];
  renderPage();
}

async function renderDashboard() {
  const data = await api("/dashboard");
  const stats = data.stats;
  document.getElementById("pageContent").innerHTML = `
    <div class="welcome-row"><div><h2>${t("Good morning, Admin 👋","អរុណសួស្តី Admin 👋")}</h2><p>${t("Here is what is happening at your restaurant today.","នេះជាសកម្មភាពរបស់ភោជនីយដ្ឋានថ្ងៃនេះ។")}</p></div><button class="primary-btn" onclick="openOrderModal()">＋ ${t("New order","ការកុម្ម៉ង់ថ្មី")}</button></div>
    <div class="stats-grid">
      ${statCard("Today's sales",money(stats.sales),"↗","Revenue today")}
      ${statCard("Today's orders",stats.orders,"▤","Orders received today")}
      ${statCard("Menu items",stats.menu,"☷","Available menu records")}
      ${statCard("Active events",stats.events,"▦","Upcoming event bookings")}
    </div>
    <div class="dashboard-grid">
      <div class="panel"><div class="panel-head"><h3>${t("Recent orders","ការកុម្ម៉ង់ថ្មីៗ")}</h3><small>${t("Latest activity","សកម្មភាពចុងក្រោយ")}</small></div>
        ${data.recent.length ? table(["Order ID","Customer","Type","Total","Status"],data.recent.map(o=>[o.order_code,o.customer_name||"Walk-in",o.order_type,money(o.total_amount),status(o.order_status)])) : `<div class="empty">${t("No orders yet. Create your first order.","មិនទាន់មានការកុម្ម៉ង់ទេ។")}</div>`}
      </div>
      <div class="panel"><div class="panel-head"><h3>${t("Quick actions","សកម្មភាពរហ័ស")}</h3></div><div class="quick-list">
        ${quick("＋","Create an order","បង្កើតការកុម្ម៉ង់","openOrderModal()")}
        ${quick("♧","Add a business partner","បន្ថែមដៃគូអាជីវកម្ម","navigate('partners')")}
        ${quick("▦","Book an event","កក់កម្មវិធី","navigate('events')")}
        ${quick("▣","Check inventory","ពិនិត្យស្តុក","navigate('inventory')")}
      </div></div>
    </div>`;
}
function statCard(title,value,icon,note){return `<div class="stat-card"><div class="stat-top"><span>${title}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div>`}
function quick(icon,en,km,action){return `<button class="quick-link" onclick="${action}"><span>${icon}</span><span><strong>${t(en,km)}</strong><small>${t("Open module","បើកមុខងារ")}</small></span><span class="arrow">→</span></button>`}
function status(s){const cls=["pending","requested","quoted"].includes(s)?"pending":s==="cancelled"?"cancelled":"";return new Safe(`<span class="status ${cls}">${esc(s||"—")}</span>`)}
function table(headers, rows){return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c==null?"—":(c instanceof Safe?c.html:esc(c))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}

async function renderResource(key) {
  const cfg=configs[key];
  const rows=await api("/"+cfg.endpoint);
  document.getElementById("pageContent").innerHTML=`
    <div class="page-heading"><div><h2>${cfg.title[language==="en"?0:1]}</h2><p>${t("Manage your restaurant records in one place.","គ្រប់គ្រងព័ត៌មានអាជីវកម្មនៅកន្លែងតែមួយ។")}</p></div><button class="primary-btn" onclick="openForm('${key}')">＋ ${t("Add new","បន្ថែមថ្មី")}</button></div>
    <div class="toolbar"><input class="search" id="searchInput" placeholder="${t("Search records...","ស្វែងរក...")}" oninput="filterTable()"></div>
    <div class="data-panel" id="resourceTable">${rows.length?table(cfg.columns.map(c=>c.replaceAll("_"," ")).map(s=>s.toUpperCase()),rows.map(row=>cfg.columns.map(c=>c==="is_available"?(row[c]?"Available":"Unavailable"):c==="price"||c==="salary"||c==="total_amount"||c==="amount"?money(row[c]):row[c]))) : `<div class="empty">${t("No records yet. Select Add New to create your first record.","មិនទាន់មានទិន្នន័យទេ។ ចុចបន្ថែមថ្មី។")}</div>`}</div>`;
}

async function renderOrders() {
  const rows=await api("/orders");
  document.getElementById("pageContent").innerHTML=`
    <div class="page-heading"><div><h2>${t("Orders & Sales","ការកុម្ម៉ង់ និងការលក់")}</h2><p>${t("Create and monitor restaurant orders.","បង្កើត និងតាមដានការកុម្ម៉ង់។")}</p></div><button class="primary-btn" onclick="openOrderModal()">＋ ${t("New order","ការកុម្ម៉ង់ថ្មី")}</button></div>
    <div class="data-panel">${rows.length?table(["ORDER ID","CUSTOMER","TYPE","TOTAL","STATUS","DATE"],rows.map(o=>[o.order_code,o.customer_name,o.order_type,money(o.total_amount),status(o.order_status),String(o.created_at).slice(0,10)])):`<div class="empty">${t("No orders yet.","មិនទាន់មានការកុម្ម៉ង់ទេ។")}</div>`}</div>`;
}

async function renderReports() {
  const r=await api("/reports/summary");
  document.getElementById("pageContent").innerHTML=`
  <div class="page-heading"><div><h2>${t("Business Reports","របាយការណ៍អាជីវកម្ម")}</h2><p>${t("Summary based on recorded transactions.","សង្ខេបតាមប្រតិបត្តិការដែលបានកត់ត្រា។")}</p></div></div>
  <div class="stats-grid">${statCard("Recorded sales",money(r.sales),"↗","All non-cancelled orders")}${statCard("Purchases",money(r.purchases),"＋","Purchase records")}${statCard("Expenses",money(r.expenses),"−","Recorded expenses")}${statCard("Estimated balance",money(r.estimatedGross),"＝","Sales minus purchases and expenses")}</div>
  <div class="panel"><p>${t("Note: This is a basic estimate, not a complete accounting profit calculation. Add all costs and verify transactions before using it for financial decisions.","ចំណាំ៖ នេះជាការប៉ាន់ស្មានមូលដ្ឋាន មិនមែនជាការគណនាចំណេញគណនេយ្យពេញលេញទេ។")}</p></div>`;
}

async function renderPage() {
  document.getElementById("pageTitle").textContent=labels[currentPage][language==="en"?0:1];
  try {
    if(currentPage==="dashboard") await renderDashboard();
    else if(currentPage==="orders") await renderOrders();
    else if(currentPage==="reports") await renderReports();
    else if(configs[currentPage]) await renderResource(currentPage);
    else document.getElementById("pageContent").innerHTML=`<div class="panel"><h2>${labels[currentPage][0]}</h2><p>${t("This module is prepared in the database foundation. We will implement its full workflow in the next development step.","មុខងារនេះមានមូលដ្ឋានក្នុង Database រួចហើយ។ យើងនឹងបង្កើតដំណើរការពេញលេញនៅជំហានបន្ទាប់។")}</p></div>`;
  } catch(e) { document.getElementById("pageContent").innerHTML=`<div class="panel"><h3>${t("Cannot load data","មិនអាចទាញយកទិន្នន័យ")}</h3><p>${esc(e.message)}</p><p>${t("Check that MySQL is running and the database has been imported.","សូមពិនិត្យ MySQL និងការនាំចូល Database។")}</p></div>`; }
}
function navigate(page) {
  currentPage=page;
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  document.getElementById("sidebar").classList.remove("open");
  renderPage();
}
function filterTable(){
  const q=document.getElementById("searchInput").value.toLowerCase();
  document.querySelectorAll("#resourceTable tbody tr").forEach(tr=>tr.style.display=tr.textContent.toLowerCase().includes(q)?"":"none");
}
function openForm(key){
  const cfg=configs[key];
  const fields=cfg.fields.map(f=>{
    const [name,en,km,type,required,options]=f;
    const label=language==="en"?en:km;
    let input=type==="select"?`<select name="${name}" ${required?"required":""}>${options.map(o=>`<option value="${o}">${o}</option>`).join("")}</select>`:`<input name="${name}" type="${type}" ${required?"required":""} ${type==="number"?'step="0.01" min="0"':""}>`;
    return `<div class="field"><label>${label}</label>${input}</div>`;
  }).join("");
  showModal(cfg.title[language==="en"?0:1],`<form id="recordForm"><div class="form-grid">${fields}</div><div class="modal-actions"><button type="button" class="secondary-btn" onclick="closeModal()">${t("Cancel","បោះបង់")}</button><button class="primary-btn">${t("Save record","រក្សាទុក")}</button></div></form>`,async()=>{
    const form=document.getElementById("recordForm");
    const body=Object.fromEntries(new FormData(form).entries());
    for(const f of cfg.fields){if(f[3]==="number"&&body[f[0]]!=="")body[f[0]]=Number(body[f[0]]);}
    await api("/"+cfg.endpoint,{method:"POST",body:JSON.stringify(body)});
    closeModal();toast(t("Record saved successfully.","បានរក្សាទុកដោយជោគជ័យ។"));renderPage();
  });
}
async function openOrderModal(){
  let menu;
  try{menu=await api("/menu");}catch(e){toast(e.message);return;}
  const choices=menu.filter(m=>m.is_available);
  if(!choices.length){toast(t("Add available menu items first.","សូមបន្ថែមមុខម្ហូបជាមុន។"));return;}
  showModal(t("Create customer order","បង្កើតការកុម្ម៉ង់អតិថិជន"),`
    <form id="orderForm"><div class="form-grid">
      <div class="field"><label>${t("Customer name","ឈ្មោះអតិថិជន")}</label><input name="customer_name" placeholder="Walk-in customer"></div>
      <div class="field"><label>${t("Order type","ប្រភេទការកុម្ម៉ង់")}</label><select name="order_type"><option value="dine_in">Dine in</option><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option><option value="partner">Partner</option></select></div>
      <div class="field"><label>${t("Menu item","មុខម្ហូប")}</label><select name="menu_item_id">${choices.map(m=>`<option value="${m.id}">${esc(m.name)} — ${money(m.price)}</option>`).join("")}</select></div>
      <div class="field"><label>${t("Quantity","ចំនួន")}</label><input name="quantity" type="number" min="1" value="1" required></div>
    </div><div class="modal-actions"><button type="button" class="secondary-btn" onclick="closeModal()">${t("Cancel","បោះបង់")}</button><button class="primary-btn">${t("Create order","បង្កើតការកុម្ម៉ង់")}</button></div></form>`,async()=>{
      const f=document.getElementById("orderForm");const d=Object.fromEntries(new FormData(f).entries());
      const result=await api("/orders",{method:"POST",body:JSON.stringify({customer_name:d.customer_name,order_type:d.order_type,items:[{menu_item_id:Number(d.menu_item_id),quantity:Number(d.quantity)}]})});
      closeModal();toast(`${t("Order created","បានបង្កើតការកុម្ម៉ង់")} ${result.order_code}`);renderPage();
    });
}
function showModal(title,body,onSave){
  const wrap=document.createElement("div");wrap.className="modal-backdrop";wrap.id="activeModal";
  wrap.innerHTML=`<div class="modal"><h3>${title}</h3>${body}</div>`;
  document.body.appendChild(wrap);
  const form=wrap.querySelector("form");
  if(form)form.addEventListener("submit",async e=>{e.preventDefault();try{await onSave();}catch(err){toast(err.message);}});
}
function closeModal(){document.getElementById("activeModal")?.remove();}

document.getElementById("navigation").addEventListener("click",e=>{const btn=e.target.closest("[data-page]");if(btn)navigate(btn.dataset.page);});
document.getElementById("languageToggle").addEventListener("click",()=>{language=language==="en"?"km":"en";setLanguage();});
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric",year:"numeric"});
renderPage();
