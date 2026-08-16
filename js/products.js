const searchInput = document.getElementById("searchInput");
const grid = document.getElementById("productGrid");
const buttons = document.querySelectorAll(".category-btn");

let products = [];


/* =========================
   LOAD PRODUCTS
========================= */

async function load() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Could not load products");
        }

        products = await response.json();

        render();

    } catch (error) {

        console.error(error);

        grid.innerHTML =
            "<p>Could not load products. Start the shop server first.</p>";
    }
}


/* =========================
   RENDER PRODUCTS
========================= */

function render() {

    const q =
        (searchInput?.value || "")
            .toLowerCase()
            .trim();

    const cat =
        document
            .querySelector(".category-btn.active")
            ?.dataset.category || "all";


    const filtered =
        products.filter(function (p) {

            const name =
                String(p.name || "")
                    .toLowerCase();

            return (
                p.inStock !== false &&
                (cat === "all" || p.category === cat) &&
                name.includes(q)
            );

        });


    if (!filtered.length) {

        grid.innerHTML =
            "<p>No products available right now.</p>";

        return;
    }


    grid.innerHTML =
        filtered.map(function (p) {

            return `
                <div
                    class="product-card"
                    data-category="${esc(p.category || "other")}"
                >

                    <div class="product-image">
                        ${picture(p.image, p.name)}
                    </div>

                    <div class="product-info">

                        <p class="product-category">
                            ${esc(label(p.category))}
                        </p>

                        <h3>
                            ${esc(p.name)}
                        </h3>

                        <p class="product-price">
                            ${Number(p.price || 0).toLocaleString()} ETB
                        </p>

                        <button
                            class="order-btn add"
                            data-id="${esc(p.id)}"
                        >
                            Add to Cart
                        </button>

                    </div>

                </div>
            `;

        }).join("");


    grid
        .querySelectorAll(".add")
        .forEach(function (button) {

            button.onclick = function () {

                const product =
                    products.find(function (p) {
                        return p.id === button.dataset.id;
                    });

                if (product) {
                    addToCart(product);
                }

            };

        });

}


/* =========================
   ADD TO CART
========================= */

function addToCart(product) {

    let cart =
        JSON.parse(
            localStorage.getItem("jujuCart")
        ) || [];


    const existing =
        cart.find(function (item) {
            return item.id === product.id;
        });


    if (existing) {

        existing.quantity =
            (Number(existing.quantity) || 1) + 1;

    } else {

        cart.push({

            id: product.id,

            name: product.name,

            price: Number(product.price) || 0,

            image: product.image || "",

            quantity: 1

        });

    }


    localStorage.setItem(
        "jujuCart",
        JSON.stringify(cart)
    );


    alert(
        product.name +
        " has been added to your cart!"
    );
}


/* =========================
   CATEGORY LABEL
========================= */

function label(category) {

    return {
        clothes: "Clothes",
        bags: "Bags",
        shoes: "Shoes",
        other: "Other"
    }[category] || category || "Other";
}


/* =========================
   HTML ESCAPE
========================= */

function esc(value) {

    return String(value ?? "")
        .replace(
            /[&<>"']/g,
            function (m) {

                return {
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#039;"
                }[m];

            }
        );
}


/* =========================
   PRODUCT IMAGE
========================= */

function picture(value, altText) {

    if (!value) {
        return "🛍️";
    }


    const image =
        String(value).trim();


    /* Uploaded image */
    if (
        image.startsWith("data:image/")
    ) {

        return `
            <img
                src="${esc(image)}"
                alt="${esc(altText || "Product")}"
                loading="lazy"
                onerror="this.style.display='none';this.parentElement.textContent='🛍️';"
            >
        `;

    }


    /* Normal image URL or path */
    if (
        image.startsWith("http://") ||
        image.startsWith("https://") ||
        image.startsWith("/") ||
        image.startsWith("images/") ||
        image.startsWith("./images/")
    ) {

        return `
            <img
                src="${esc(image)}"
                alt="${esc(altText || "Product")}"
                loading="lazy"
                onerror="this.style.display='none';this.parentElement.textContent='🛍️';"
            >
        `;

    }


    /* Emoji */
    if (
        image.length <= 8 &&
        !image.includes("/") &&
        !image.includes("base64")
    ) {

        return esc(image);

    }


    return "🛍️";
}


/* =========================
   SEARCH
========================= */

if (searchInput) {

    searchInput.addEventListener(
        "input",
        render
    );

}


/* =========================
   CATEGORY BUTTONS
========================= */

buttons.forEach(
    function (button) {

        button.addEventListener(
            "click",
            function () {

                buttons.forEach(
                    function (b) {

                        b.classList.remove("active");

                    }
                );


                button.classList.add("active");

                render();

            }
        );

    }
);


/* =========================
   START
========================= */

load();