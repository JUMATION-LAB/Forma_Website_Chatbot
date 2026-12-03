// The storefront reads its catalog from products.js.
const byId = (id) => document.getElementById(id);
const money = (amount) => "UGX " + new Intl.NumberFormat("en-UG").format(amount);
const findProduct = (id) => products.find((product) => product.id === id);
const categories = ["All", ...new Set(products.map((product) => product.category))];
const dialog = byId("dialog");
const storageKey = "forma-shopping-bag-v1";
let category = "All";
let bag = {};
let toastTimer;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  for (const product of products) {
    const quantity = saved?.[product.id];
    if (Number.isInteger(quantity) && quantity > 0 && product.stock > 0) {
      bag[product.id] = Math.min(quantity, product.stock);
    }
  }
} catch { /* The bag also works in memory when storage is unavailable. */ }

function stockLabel(product) {
  if (!product.stock) return "Sold out";
  if (product.stock <= 2) return "Only " + product.stock + " left";
  return "In stock";
}

function drawCatalog() {
  const visible = products.filter((product) =>
    (category === "All" || product.category === category) &&
    (!byId("inStock").checked || product.stock > 0));
  const order = byId("sort").value;
  if (order === "low") visible.sort((a, b) => a.price - b.price);
  if (order === "high") visible.sort((a, b) => b.price - a.price);
  if (order === "name") visible.sort((a, b) => a.name.localeCompare(b.name));
  byId("count").textContent = visible.length + (visible.length === 1 ? " product" : " products");
  byId("categories").innerHTML = categories.map((item) =>
    '<button data-category="' + item + '" aria-pressed="' + (category === item) + '">' +
    (item === "All" ? "All products" : item) + '</button>').join("");
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === category) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  // Card markup uses only the fixed, locally authored catalog.
  byId("grid").innerHTML = visible.map((product) => `
    <article>
      <button class="photo" style="--bg:${product.background}" data-view="${product.id}" aria-label="View ${product.name}">
        <img src="images/${product.id}.webp" alt="${product.name} in ${product.color}">
        <span class="badge ${product.stock === 0 ? "out" : product.stock <= 2 ? "low" : ""}"><i></i>${stockLabel(product)}</span>
      </button>
      <p class="meta">${product.brand} · ${product.category}</p>
      <button class="name" data-view="${product.id}">${product.name}</button>
      <div class="priceRow"><span>${money(product.price)}</span><button class="add" data-add="${product.id}" aria-label="Add ${product.name} to bag" ${product.stock ? "" : "disabled"}>+</button></div>
    </article>`).join("") || "<p>No products match these filters.</p>";
}

function selectCategory(value, scroll) {
  category = value;
  drawCatalog();
  if (scroll) byId("catalog").scrollIntoView({ block: "start" });
}

function notify(message) {
  byId("toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => byId("toast").textContent = "", 2400);
}

function updateBag(id, change) {
  const product = findProduct(id);
  if (!product) return false;
  const quantity = (bag[id] || 0) + change;
  if (quantity > product.stock) {
    notify("All available units are already in your bag.");
    return false;
  }
  if (quantity <= 0) delete bag[id];
  else bag[id] = quantity;
  try { localStorage.setItem(storageKey, JSON.stringify(bag)); } catch { }
  showBagCount();
  return true;
}

function showBagCount() {
  byId("bagCount").textContent = Object.values(bag).reduce((sum, n) => sum + n, 0);
}

function openDialog(title, markup) {
  byId("dialogTitle").textContent = title;
  byId("dialogBody").innerHTML = markup;
  dialog.setAttribute("aria-labelledby", "dialogTitle");
  if (!dialog.open) dialog.showModal();
}

function showProduct(product) {
  openDialog(product.name, `
    <img class="detailPhoto" style="--bg:${product.background}" src="images/${product.id}.webp" alt="${product.name}, ${product.color}">
    <p class="meta">${product.brand} · ${product.category}</p>
    <p>${product.detail} · ${product.color}</p><p><strong>${money(product.price)}</strong> · ${product.stock} available</p>
    <button class="primary" data-add="${product.id}" ${product.stock ? "" : "disabled"}>${product.stock ? "Add to bag" : "Sold out"}</button>`);
}

function showBag() {
  const items = products.filter((p) => bag[p.id]);
  const total = items.reduce((sum, p) => sum + bag[p.id] * p.price, 0);
  const lines = items.map((p) => `
    <div class="line"><img src="images/${p.id}.webp" alt=""><div><strong>${p.name}</strong><small>${money(p.price)} each</small></div>
    <div class="qty"><button data-change="-1" data-id="${p.id}" aria-label="Remove one ${p.name}">−</button>
    <span>${bag[p.id]}</span><button data-change="1" data-id="${p.id}" aria-label="Add one ${p.name}" ${bag[p.id] >= p.stock ? "disabled" : ""}>+</button></div></div>`).join("");
  openDialog("Your bag", items.length ? lines + '<div class="total"><span>Subtotal</span><strong>' + money(total) +
    '</strong></div><p>Demo store · Purchases are disabled.</p>' : "<p>Your bag is empty.</p>");
}

document.addEventListener("click", (event) => {
  const control = event.target.closest("button, a");
  if (!control) return;
  if (control.dataset.category) selectCategory(control.dataset.category, false);
  if (control.dataset.nav) selectCategory(control.dataset.nav, false);
  if (control.dataset.view) showProduct(findProduct(control.dataset.view));
  if (control.dataset.add && updateBag(control.dataset.add, 1)) {
    if (dialog.open) showBag();
    else notify(findProduct(control.dataset.add).name + " added to your bag");
  }
  if (control.dataset.change) {
    updateBag(control.dataset.id, Number(control.dataset.change));
    showBag();
  }
});
byId("shopAudio").onclick = () => selectCategory("Audio", true);
byId("featured").onclick = () => showProduct(findProduct("airpods-max"));
byId("bagButton").onclick = showBag;
byId("sort").onchange = drawCatalog;
byId("inStock").onchange = drawCatalog;
byId("close").onclick = () => dialog.close();
drawCatalog();
showBagCount();



// Chatbot Code
const helperButton = document.getElementById("helper-button");
const helperPanel = document.getElementById("helper-panel");
const closePanelBtn = document.getElementById("close-panel");

console.log("Out")
if(closePanelBtn){
  closePanelBtn.addEventListener("click", ()=>{
     helperPanel.hidden = !helperPanel.hidden;
    console.log("Clicked")

})
}


helperButton.addEventListener("click", () => {
  helperPanel.hidden = !helperPanel.hidden;

  const isOpen = !helperPanel.hidden;
  helperButton.setAttribute("aria-expanded", String(isOpen));
  helperButton.setAttribute(
    "aria-label",
    isOpen ? "Close shopping helper" : "Open shopping helper"
  );
});

