// Variables Globales
let products = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentProduct = {};
let allCategories = [];

// 1. Inicialización
document.addEventListener('DOMContentLoaded', () => {
    updateCartUI();
    fetchProducts();
});

// 2. Consumir API
async function fetchProducts() {
    const container = document.getElementById('products-container');
    
    try {
        const response = await fetch('https://fakestoreapi.com/products');
        products = await response.json();
        
        // Extraer categorías únicas para el menú lateral
        setupCategories(products);
        // Renderizar todos los productos inicialmente
        renderProducts(products);
    } catch (error) {
        container.innerHTML = `<div class="col-12 text-center"><div class="alert alert-danger">Error cargando productos. Verifica tu conexión.</div></div>`;
        console.error(error);
    }
}

// 3. Configurar Menú Lateral de Categorías
function setupCategories(items) {
    // Obtener categorías únicas
    const categories = ['all', ...new Set(items.map(p => p.category))];
    const listContainer = document.getElementById('category-list-offcanvas');
    
    listContainer.innerHTML = '';

    categories.forEach(cat => {
        const name = cat === 'all' ? 'Todo el Catálogo' : capitalize(cat);
        const activeClass = cat === 'all' ? 'active' : '';
        
        const btn = document.createElement('button');
        btn.className = `list-group-item list-group-item-action ${activeClass}`;
        btn.innerHTML = cat === 'all' ? `<i class="fas fa-border-all me-2"></i> ${name}` : `<i class="fas fa-tag me-2"></i> ${name}`;
        btn.onclick = () => {
            filterProducts(cat);
            // Actualizar estado activo visual
            document.querySelectorAll('.list-group-item').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            // Cerrar el menú lateral en móvil al hacer click
            const offcanvasEl = document.getElementById('offcanvasCategories');
            const offcanvas = bootstrap.Offcanvas.getInstance(offcanvasEl);
            if (offcanvas) offcanvas.hide();
        };
        listContainer.appendChild(btn);
    });
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// 4. Renderizar Productos
function renderProducts(list) {
    const container = document.getElementById('products-container');
    container.innerHTML = '';

    if(list.length === 0) {
        container.innerHTML = '<div class="col-12 text-center py-5 text-muted">No hay productos en esta categoría.</div>';
        return;
    }

    list.forEach(product => {
        const card = `
            <div class="col-sm-6 col-md-4 col-lg-3 animate-zoom-in">
                <div class="product-card shadow-sm h-100">
                    <div class="card-img-container">
                        <img src="${product.image}" alt="${product.title}">
                    </div>
                    <div class="card-body">
                        <div>
                            <small class="text-muted text-uppercase" style="font-size: 0.7rem;">${product.category}</small>
                            <h5 class="card-title mt-1">${product.title}</h5>
                        </div>
                        <div class="d-flex justify-content-between align-items-center mt-3">
                            <span class="price-tag">$${product.price.toFixed(2)}</span>
                            <button class="btn btn-outline-primary btn-sm rounded-pill px-3" onclick="openProductModal(${product.id})">
                                Ver <i class="fas fa-eye"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += card;
    });
}

// 5. Filtros
function filterProducts(category) {
    const indicator = document.getElementById('category-indicator');
    if (category === 'all') {
        renderProducts(products);
        indicator.innerText = "Todas las categorías";
    } else {
        const filtered = products.filter(p => p.category === category);
        renderProducts(filtered);
        indicator.innerText = capitalize(category);
    }
}

// 6. Modal Detalle Producto
function openProductModal(id) {
    currentProduct = products.find(p => p.id === id);
    
    document.getElementById('modal-img').src = currentProduct.image;
    document.getElementById('modal-title').innerText = currentProduct.title;
    document.getElementById('modal-category').innerText = capitalize(currentProduct.category);
    document.getElementById('modal-desc').innerText = currentProduct.description;
    document.getElementById('modal-price').innerText = currentProduct.price.toFixed(2);
    document.getElementById('modal-qty').value = 1;
    
    new bootstrap.Modal(document.getElementById('productModal')).show();
}

function addToCartFromModal() {
    const qtyInput = document.getElementById('modal-qty');
    const qty = parseInt(qtyInput.value);
    
    if(qty < 1) return;

    addToCart(currentProduct, qty);
    
    // Cerrar modal producto
    bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
}

// 7. Lógica del Carrito
function addToCart(product, quantity = 1) {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
        existing.quantity += quantity;
    } else {
        cart.push({ ...product, quantity: quantity });
    }
    saveCart();
    updateCartUI();
    showToast();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    saveCart();
    updateCartUI();
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function updateCartUI() {
    const countBadge = document.getElementById('cart-count');
    const container = document.getElementById('cart-items');
    const totalElem = document.getElementById('cart-total');
    
    const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);
    countBadge.innerText = totalQty;

    if (cart.length === 0) {
        container.innerHTML = '<div class="text-center py-4 text-muted"><i class="fas fa-shopping-basket fa-3x mb-3 opacity-25"></i><p>Tu carrito está vacío</p></div>';
        totalElem.innerText = '0.00';
        return;
    }

    let html = '';
    let grandTotal = 0;

    cart.forEach(item => {
        const subtotal = item.price * item.quantity;
        grandTotal += subtotal;
        html += `
            <div class="d-flex align-items-center bg-white p-2 rounded border-bottom">
                <img src="${item.image}" style="width: 50px; height: 50px; object-fit: contain;" class="me-3">
                <div class="flex-grow-1">
                    <h6 class="mb-0 text-truncate" style="max-width: 180px;">${item.title}</h6>
                    <small class="text-muted">$${item.price} x ${item.quantity}</small>
                </div>
                <div class="text-end">
                    <div class="fw-bold text-primary">$${subtotal.toFixed(2)}</div>
                    <button class="btn btn-link text-danger btn-sm p-0 text-decoration-none" onclick="removeFromCart(${item.id})">Eliminar</button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
    totalElem.innerText = grandTotal.toFixed(2);
}

function showToast() {
    const toastEl = document.getElementById('liveToast');
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
}

// 8. Checkout y Pago
function goToCheckout() {
    if (cart.length === 0) return;
    bootstrap.Modal.getInstance(document.getElementById('cartModal')).hide();
    new bootstrap.Modal(document.getElementById('checkoutModal')).show();
}

// Formateadores de input para tarjeta
function formatCardNumber(input) {
    let value = input.value.replace(/\D/g, '');
    value = value.replace(/(.{4})/g, '$1 ').trim();
    input.value = value;
}

function formatExpiry(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length >= 2) {
        value = value.substring(0, 2) + '/' + value.substring(2, 4);
    }
    input.value = value;
}

function processPayment(event) {
    event.preventDefault();
    const btn = event.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    
    btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Procesando...';
    btn.disabled = true;

    setTimeout(() => {
        generateReceipt();
        cart = [];
        saveCart();
        updateCartUI();
        
        btn.innerHTML = originalText;
        btn.disabled = false;
        bootstrap.Modal.getInstance(document.getElementById('checkoutModal')).hide();
        alert("¡Pago Exitoso! Gracias por tu compra en TiendaMEBO.");
    }, 2000);
}

// 9. Generar Ticket PDF
function generateReceipt() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: [80, 200] // Formato térmico
    });

    const name = document.getElementById('card-name').value;
    let y = 10;

    doc.setFont("courier", "bold");
    doc.setFontSize(12);
    doc.text("TIENDAMEBO", 40, y, { align: "center" });
    y += 5;
    
    doc.setFontSize(9);
    doc.setFont("courier", "normal");
    doc.text("Tu tienda online favorita", 40, y, { align: "center" });
    y += 5;
    doc.text("Santo Domingo, Rep. Dom.", 40, y, { align: "center" });
    y += 8;

    doc.text("--------------------------------", 40, y, { align: "center" });
    y += 5;
    doc.text(`FECHA: ${new Date().toLocaleDateString()}`, 5, y);
    y += 5;
    doc.text(`CLIENTE: ${name}`, 5, y);
    y += 5;
    doc.text("--------------------------------", 40, y, { align: "center" });
    y += 5;

    let total = 0;
    cart.forEach(item => {
        const sub = item.price * item.quantity;
        total += sub;
        // Nombre truncado
        const title = item.title.substring(0, 18);
        doc.text(`${item.quantity} x ${title}`, 5, y);
        doc.text(sub.toFixed(2), 75, y, { align: "right" });
        y += 5;
    });

    doc.text("--------------------------------", 40, y, { align: "center" });
    y += 5;
    doc.setFont("courier", "bold");
    doc.setFontSize(11);
    doc.text(`TOTAL: $${total.toFixed(2)}`, 75, y, { align: "right" });
    
    y += 10;
    doc.setFontSize(9);
    doc.text("¡GRACIAS POR SU COMPRA!", 40, y, { align: "center" });

    doc.save(`Recibo_TiendaMEBO_${Date.now()}.pdf`);
}