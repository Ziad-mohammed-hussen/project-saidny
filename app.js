const API_BASE = "http://localhost:8000";

const forms = {
  blood_bank: `
    <label>اسم بنك الدم</label><input name="name" placeholder="اسم المركز" required />
    <label>المدينة</label><input name="city" placeholder="مثال: القاهرة" required />
    <label>البريد الإلكتروني</label><input name="email" type="email" required />
    <label>كلمة المرور</label><input name="password" type="password" required />
    <button type="submit">تسجيل</button>
  `,
  organization: `
    <label>اسم الجمعية</label><input name="name" required />
    <label>المدينة</label><input name="city" required />
    <label>السجل/الترخيص</label><input name="license" />
    <label>البريد الإلكتروني</label><input name="email" type="email" required />
    <label>كلمة المرور</label><input name="password" type="password" required />
    <button type="submit">تسجيل</button>
  `,
  donor: `
    <label>الاسم الكامل</label><input name="name" required />
    <label>المدينة</label><input name="city" required />
    <label>نوع المساعدة المفضلة</label><input name="preference" placeholder="دم، غذاء، مال..." />
    <label>البريد الإلكتروني</label><input name="email" type="email" required />
    <label>كلمة المرور</label><input name="password" type="password" required />
    <button type="submit">تسجيل</button>
  `,
  recipient: `
    <label>الاسم</label><input name="name" required />
    <label>المدينة</label><input name="city" required />
    <label>نوع الطلب</label><input name="need_type" placeholder="مالية/غذائية/طبية/دم" required />
    <label>وصف الحالة</label><input name="description" />
    <label>البريد الإلكتروني</label><input name="email" type="email" required />
    <label>كلمة المرور</label><input name="password" type="password" required />
    <button type="submit">تسجيل</button>
  `,
};

const roleSelect = document.getElementById("role");
const formArea = document.getElementById("form-area");
const casesGrid = document.getElementById("cases-grid");
const urgentGrid = document.getElementById("urgent-grid");
const banksSearch = document.createElement("div");
banksSearch.className = "filter-row";
banksSearch.innerHTML = `
  <input id="bank-q" placeholder="بحث بالمحافظة/المستشفى/الهاتف/العنوان" style="flex:1; padding:10px 12px; border-radius:10px; border:1px solid #cfe0f5;" />
  <button class="ghost" id="bank-search-btn">بحث</button>
`;
const banksGrid = document.createElement("div");
banksGrid.className = "cards-grid";
document.querySelector("#partners").insertAdjacentElement("afterend", banksSearch);
banksSearch.insertAdjacentElement("afterend", banksGrid);

const renderCaseCard = (c) => `
  <div class="case-card">
    <div class="badge">${c.type}</div>
    <h4>${c.title || "حالة"}</h4>
    <div class="meta">${c.city || "غير محدد"} • درجة الاحتياج: ${c.need_level || c.need || "-"}</div>
    <button class="primary" style="margin-top:10px;">تبرع الآن</button>
  </div>
`;

const renderCards = (list, container, renderer = renderCaseCard) => {
  container.innerHTML = list.length
    ? list.map(renderer).join("")
    : `<div style="grid-column:1/-1;">لا توجد بيانات</div>`;
};

roleSelect.addEventListener("change", () => {
  if (!forms[roleSelect.value]) {
    formArea.innerHTML = "";
    return;
  }
  formArea.innerHTML = `<form id="signup-form" class="stack">${forms[roleSelect.value]}</form>`;
  const form = document.getElementById("signup-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = Object.fromEntries(fd.entries());
    body.role = roleSelect.value;
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      alert("تم التسجيل بنجاح");
      form.reset();
    } else {
      const err = await res.json();
      alert("فشل التسجيل: " + (err.error || "خطأ"));
    }
  });
});

async function loadCases() {
  const city = document.getElementById("filter-city").value;
  const type = document.getElementById("filter-type").value;
  const params = new URLSearchParams();
  if (city) params.append("city", city);
  if (type) params.append("type", type);
  const res = await fetch(`${API_BASE}/requests?${params.toString()}`);
  const data = res.ok ? await res.json() : [];
  renderCards(data, casesGrid);
}

document.getElementById("apply-filters").addEventListener("click", loadCases);

async function loadUrgent() {
  const res = await fetch(`${API_BASE}/requests?type=blood`);
  const data = res.ok ? await res.json() : [];
  const urgentList = data.filter((d) => (d.need_level || 0) >= 4);
  renderCards(
    urgentList,
    urgentGrid,
    (u) => `
    <div class="case-card">
      <div class="badge">عاجل</div>
      <h4>${u.title || "طلب دم"}</h4>
      <div class="meta">${u.city || "غير محدد"}</div>
      <button class="primary" style="margin-top:10px;">تواصل</button>
    </div>`
  );
}

async function loadBanks(query = "") {
  const res = await fetch(`${API_BASE}/blood-banks?q=${encodeURIComponent(query)}`);
  const data = res.ok ? await res.json() : [];
  renderCards(
    data,
    banksGrid,
    (b) => `
    <div class="case-card">
      <div class="badge">بنك دم</div>
      <h4>${b.hospital}</h4>
      <div class="meta">${b.governorate || ""}</div>
      <div class="meta">${b.phone || ""}</div>
      <div class="meta">${b.address || ""}</div>
    </div>`
  );
}

document.getElementById("bank-search-btn").addEventListener("click", () => {
  const q = document.getElementById("bank-q").value;
  loadBanks(q);
});

loadCases();
loadUrgent();
loadBanks();

