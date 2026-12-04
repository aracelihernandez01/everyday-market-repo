// Araceli Hernandez - Final (Capstone) Lab Project

// Product sale and stock overrides
const demoOverrides = {
  1: { onSale: true, salePrice: 6.99 },
  2: { onSale: true, salePrice: 12.99 },
  4: { inStock: false },
  7: { onSale: true, salePrice: 9.99 },
  14: { inStock: false },
};

let products = [];
let currentCategory = "all";
let currentSort = "default";

// Shopping cart
const cart = {
  items: [],

  // Add a product or increase its quantity
  addItem(product) {
    if (!product.inStock) return;

    const existingItem = this.items.find(
      (item) => item.id === product.id
    );

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      this.items.push({
        id: product.id,
        name: product.name,
        price: effectivePrice(product),
        quantity: 1,
      });
    }

    this.render();
  },

  // Decrease the quantity of a product
  decreaseItem(id) {
    const item = this.items.find((item) => item.id === id);

    if (!item) {
      console.warn("Item not found in cart.");
      return;
    }

    item.quantity -= 1;

    if (item.quantity <= 0) {
      this.items = this.items.filter(
        (item) => item.id !== id
      );
    }

    this.render();
  },

  // Remove an item completely
  removeItem(id) {
    this.items = this.items.filter(
      (item) => item.id !== id
    );

    this.render();
  },

  // Calculate the grand total
  getTotal() {
    return this.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
  },

  // Calculate the total item count
  getItemCount() {
    return this.items.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
  },

  // Update the shopping cart display
  render() {
    renderCartSummary(
      this.items,
      this.getTotal(),
      this.getItemCount()
    );
  },
};

// DOM references
const productGrid = document.querySelector("#product-grid");
const statusMessage = document.querySelector("#status-message");
const categoryFilter = document.querySelector("#category-filter");
const sortSelect = document.querySelector("#sort-select");
const cartItemsEl = document.querySelector("#cart-items");
const cartTotalEl = document.querySelector("#cart-total");
const cartCountEl = document.querySelector("#cart-count");
const checkoutForm = document.querySelector("#checkout-form");
const checkoutMessage = document.querySelector("#checkout-message");

// Fetch real product data from the API
async function loadProducts() {
  statusMessage.textContent = "Loading products…";
  productGrid.innerHTML = "";

  try {
    const response = await fetch("https://dummyjson.com/products");

    if (!response.ok) {
      throw new Error(
        `Request failed with status ${response.status}`
      );
    }

    const data = await response.json();
    const raw = data.products;

    // Combine API data with custom product overrides
    products = raw.map((item) => {
      const overrides = demoOverrides[item.id] || {};

      return {
        id: item.id,
        name: item.title,
        price: item.price,
        category: item.category,
        thumbnail: item.thumbnail,
        inStock: true,
        onSale: false,
        ...overrides,
      };
    });

    populateCategoryFilter(products);
    statusMessage.textContent = "";
    renderProducts(getVisibleProducts());

  } catch (error) {
    console.error("loadProducts failed:", error);

    statusMessage.textContent =
      "Couldn't load products right now. Please check your connection and try again.";
  }
}

// Populate the category dropdown
function populateCategoryFilter(list) {
  categoryFilter.innerHTML =
    '<option value="all">All Categories</option>';

  const categories = [
    ...new Set(list.map((p) => p.category))
  ].sort();

  categories.forEach((cat) => {
    const option = document.createElement("option");

    option.value = cat;
    option.textContent = cat
      .split("-")
      .map((word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(" ");

    categoryFilter.appendChild(option);
  });
}

// Return the correct product price
function effectivePrice(product) {
  return product.onSale
    ? product.salePrice
    : product.price;
}

// Filter and sort products
function getVisibleProducts() {
  let list = [...products];

  if (currentCategory !== "all") {
    list = list.filter(
      (p) => p.category === currentCategory
    );
  }

  if (currentSort === "asc") {
    list = [...list].sort(
      (a, b) => effectivePrice(a) - effectivePrice(b)
    );
  } else if (currentSort === "desc") {
    list = [...list].sort(
      (a, b) => effectivePrice(b) - effectivePrice(a)
    );
  }

  return list;
}

// Render product cards
function renderProducts(list) {
  productGrid.innerHTML = "";
  document.querySelector("#product-count").textContent =
    `Showing ${list.length} of ${products.length} products`;
  if (list.length === 0) {
    productGrid.innerHTML =
      "<p>No products match this filter.</p>";
    return;
  }

  list.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";

    let badgeHtml = "";

    if (product.onSale) {
      badgeHtml =
        `<span class="badge badge-sale">Sale</span>`;
    } else if (!product.inStock) {
      badgeHtml =
        `<span class="badge badge-stock">Out of Stock</span>`;
    }

    const priceHtml = product.onSale
      ? `<span class="price-original">$${product.price.toFixed(2)}</span>
         <span class="price-sale">$${product.salePrice.toFixed(2)}</span>`
      : `<span class="price">$${product.price.toFixed(2)}</span>`;

    card.innerHTML = `
      ${badgeHtml}

      <img class="product-image"
           src="${product.thumbnail}"
           alt="${escapeHtml(product.name)}">

      <h3 class="product-name">
        ${escapeHtml(product.name)}
      </h3>

      <p class="product-category">
        ${escapeHtml(product.category)}
      </p>

      <p class="product-price">
        ${priceHtml}
      </p>

      <p class="stock-status ${product.inStock ? "available" : "unavailable"}">
        ${product.inStock ? "In Stock" : "Out of Stock"}
      </p>

      <button class="add-to-cart-btn"
              data-id="${product.id}"
              ${product.inStock ? "" : "disabled"}>
        ${product.inStock ? "Add to Cart" : "Out of Stock"}
      </button>
    `;

    productGrid.appendChild(card);
  });
}

// Render shopping cart summary
function renderCartSummary(items, total, count) {
  cartItemsEl.innerHTML = "";

  if (items.length === 0) {
    cartItemsEl.innerHTML =
      `<li class="cart-empty">Your cart is empty.</li>`;
  } else {
    items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "cart-item";

      li.innerHTML = `
        <span>
          ${escapeHtml(item.name)} &times; ${item.quantity}
        </span>

        <span>
          $${(item.price * item.quantity).toFixed(2)}
        </span>

        <button class="qty-btn"
                data-action="decrease"
                data-id="${item.id}"
                aria-label="Decrease quantity">
          &minus;
        </button>

        <button class="qty-btn"
                data-action="remove"
                data-id="${item.id}"
                aria-label="Remove item">
          &times;
        </button>
      `;

      cartItemsEl.appendChild(li);
    });
  }

  cartTotalEl.textContent = total.toFixed(2);
  cartCountEl.textContent = count;
}

// Prevent product names from breaking HTML
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;

  return div.innerHTML
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Add to Cart event listener
productGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".add-to-cart-btn");

  if (!button || button.disabled) return;

  const id = Number(button.dataset.id);
  const product = products.find((p) => p.id === id);

  if (!product) {
    console.warn(`Product ${id} was not found.`);
    return;
  }

  cart.addItem(product);
});

// Cart quantity and removal event listener
cartItemsEl.addEventListener("click", (event) => {
  const button = event.target.closest(".qty-btn");

  if (!button) return;

  const id = Number(button.dataset.id);

  if (button.dataset.action === "decrease") {
    cart.decreaseItem(id);
  } else if (button.dataset.action === "remove") {
    cart.removeItem(id);
  }
});

// Category filter event listener
categoryFilter.addEventListener("change", (event) => {
  currentCategory = event.target.value;
  renderProducts(getVisibleProducts());
});

// Price sorting event listener
sortSelect.addEventListener("change", (event) => {
  currentSort = event.target.value;
  renderProducts(getVisibleProducts());
});

// Scroll to the shopping cart
document.querySelector("#cart-toggle")
  .addEventListener("click", () => {
    document.querySelector("#cart-panel")
      .scrollIntoView({ behavior: "smooth" });
  });

// Checkout form
// Checkout form validation and order confirmation
checkoutForm.noValidate = true;

checkoutForm.addEventListener("submit", (event) => {
  event.preventDefault();

  // Prevent checkout when the cart is empty
  if (cart.items.length === 0) {
    checkoutMessage.textContent =
      "Your cart is empty. Please add products before checking out.";

    checkoutMessage.className =
      "checkout-message checkout-error";

    return;
  }

  // Validate the required checkout fields
  const requiredFields =
    checkoutForm.querySelectorAll("[required]");

  const hasEmptyFields = Array.from(requiredFields).some(
    (field) => field.value.trim() === ""
  );

  if (hasEmptyFields || !checkoutForm.checkValidity()) {
    checkoutMessage.textContent =
      "Please complete all required fields and enter a valid email address.";

    checkoutMessage.className =
      "checkout-message checkout-error";

    checkoutForm.reportValidity();

    return;
  }

  // Calculate the final order details
  const itemCount = cart.getItemCount();
  const total = cart.getTotal().toFixed(2);

  // Display order confirmation
  checkoutMessage.textContent =
    `Thank you for shopping with Everyday Market! Your order of ${itemCount} item(s), totaling $${total}, has been placed successfully.`;

  checkoutMessage.className =
    "checkout-message checkout-success";

  // Clear the cart and reset the checkout form
  cart.items = [];
  cart.render();
  checkoutForm.reset();
});

// Initialize the storefront
loadProducts();
// Reset category and price filters
document.querySelector("#reset-filters")
  .addEventListener("click", () => {
    currentCategory = "all";
    currentSort = "default";

    categoryFilter.value = "all";
    sortSelect.value = "default";

    renderProducts(getVisibleProducts());
  });
cart.render();

loadProducts();
cart.render();