// Supabase ki details baad me yahan dalenge
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_KEY = "YOUR_SUPABASE_ANON_KEY";

let db = null;
if (!SUPABASE_URL.includes("YOUR_")) {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// Jab tak Supabase connect nahi hota, ye demo products dikhenge
const demoProducts = [
  { id: 1, name: "Matte Lipstick", category: "Makeup", price: 850, description: "Long lasting matte lipstick, soft pink shade.", image_url: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600", stock: 20 },
  { id: 2, name: "Vitamin C Serum", category: "Skincare", price: 1450, description: "Brightening serum for glowing skin.", image_url: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600", stock: 15 },
  { id: 3, name: "Argan Hair Oil", category: "Hair", price: 950, description: "Nourishing oil for soft and shiny hair.", image_url: "https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=600", stock: 25 },
  { id: 4, name: "Blush Palette", category: "Makeup", price: 1200, description: "4 soft blush shades in one palette.", image_url: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600", stock: 10 }
];

let products = [];
let cart = JSON.parse(localStorage.getItem("cart") || "[]");
let currentCategory = "All";

const grid = document.getElementById("productGrid");

async function loadProducts() {
  if (db) {
    const { data, error } = await db.from("products").select("*").order("id");
    if (!error && data.length) { products = data; renderProducts(); return; }
  }
  products = demoProducts;
  renderProducts();
}

function renderProducts() {
  const list = currentCategory === "All"
    ? products
    : products.filter(p => p.category === currentCategory);

  if (!list.length) {
    grid.innerHTML = '<p class="loading">Is category me abhi koi product nahi.</p>';
    return;
  }

  grid.innerHTML = list.map(p => `
    <div class="card">
      <img src="${p.image_url}" alt="${p.name}">
      <div class="card-body">
        <div class="cat">${p.category}</div>
        <h3>${p.name}</h3>
        <p class="desc">${p.description || ""}</p>
        <div class="price-row">
          <span class="price">Rs ${p.price}</span>
          <button class="add-btn" ${p.stock <= 0 ? "disabled" : ""} onclick="addToCart(${p.id})">
            ${p.stock <= 0 ? "Out of Stock" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  `).join("");
}

document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentCategory = btn.dataset.category;
    renderProducts();
  });
});

function saveCart() { localStorage.setItem("cart", JSON.stringify(cart)); }

function addToCart(id) {
  const product = products.find(p => p.id === id);
  const item = cart.find(i => i.id === id);
  if (item) item.qty++;
  else cart.push({ id: product.id, name: product.name, price: product.price, image_url: product.image_url, qty: 1 });
  saveCart(); renderCart(); showToast(product.name + " cart me add ho gaya ✅");
}

function changeQty(id, change) {
  const item = cart.find(i => i.id === id);
  item.qty += change;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  saveCart(); renderCart();
}

function removeItem(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart(); renderCart();
}

function cartTotal() { return cart.reduce((sum, i) => sum + i.price * i.qty, 0); }

function renderCart() {
  document.getElementById("cartCount").textContent =
    cart.reduce((sum, i) => sum + i.qty, 0);
  document.getElementById("cartTotal").textContent = "Rs " + cartTotal();
  document.getElementById("orderTotal").textContent = "Rs " + cartTotal();

  const box = document.getElementById("cartItems");
  if (!cart.length) { box.innerHTML = "<p>Cart khaali hai 🛒</p>"; return; }

  box.innerHTML = cart.map(i => `
    <div class="cart-item">
      <img src="${i.image_url}" alt="${i.name}">
      <div>
        <h4>${i.name}</h4>
        <p>Rs ${i.price}</p>
        <div class="qty">
          <button onclick="changeQty(${i.id}, -1)">−</button>
          <span>${i.qty}</span>
          <button onclick="changeQty(${i.id}, 1)">+</button>
        </div>
        <button class="remove" onclick="removeItem(${i.id})">Remove</button>
      </div>
    </div>
  `).join("");
}

const drawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");
const modal = document.getElementById("checkoutModal");

function openCart() { drawer.classList.add("open"); overlay.classList.add("show"); }
function closeCart() { drawer.classList.remove("open"); overlay.classList.remove("show"); }

document.getElementById("cartBtn").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);

document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (!cart.length) { showToast("Pehle cart me kuch add karo 🛒"); return; }
  closeCart(); modal.classList.add("show");
});
document.getElementById("closeModal").addEventListener("click", () => modal.classList.remove("show"));

document.getElementById("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const order = {
    customer_name: document.getElementById("custName").value,
    phone: document.getElementById("custPhone").value,
    address: document.getElementById("custAddress").value,
    items: cart,
    total: cartTotal(),
    status: "pending"
  };

  if (db) {
    const { error } = await db.from("orders").insert(order);
    if (error) { showToast("Order save nahi hua, dobara try karo ❌"); return; }
  }

  cart = []; saveCart(); renderCart();
  modal.classList.remove("show");
  e.target.reset();
  showToast("Order mil gaya! Shukriya 🎉");
});

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}

loadProducts();
renderCart();