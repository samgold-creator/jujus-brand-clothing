// =========================
// LOAD CART
// =========================

let cart =
    JSON.parse(
        localStorage.getItem("jujuCart")
    ) || [];


// =========================
// GET ELEMENTS
// =========================

const cartItems =
    document.getElementById("cartItems");

const cartSummary =
    document.getElementById("cartSummary");

const emptyCart =
    document.getElementById("emptyCart");

const itemCount =
    document.getElementById("itemCount");

const cartTotal =
    document.getElementById("cartTotal");


// =========================
// ESCAPE HTML
// =========================

function esc(value) {

    return String(value ?? "").replace(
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


// =========================
// PRODUCT IMAGE
// =========================

function picture(value, name) {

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
                alt="${esc(name || "Product")}"
                loading="lazy"
                style="
                    width:100%;
                    height:100%;
                    object-fit:cover;
                    display:block;
                "
                onerror="this.style.display='none';this.parentElement.textContent='🛍️';"
            >
        `;

    }


    /* Normal image URL/path */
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
                alt="${esc(name || "Product")}"
                loading="lazy"
                style="
                    width:100%;
                    height:100%;
                    object-fit:cover;
                    display:block;
                "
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


// =========================
// DISPLAY CART
// =========================

function displayCart() {

    if (!cartItems) {
        return;
    }


    cartItems.innerHTML = "";


    /* Empty cart */

    if (cart.length === 0) {

        if (emptyCart) {
            emptyCart.style.display = "block";
        }

        if (cartSummary) {
            cartSummary.style.display = "none";
        }

        if (itemCount) {
            itemCount.textContent = "0";
        }

        if (cartTotal) {
            cartTotal.textContent = "0 ETB";
        }

        return;
    }


    /* Cart has products */

    if (emptyCart) {
        emptyCart.style.display = "none";
    }

    if (cartSummary) {
        cartSummary.style.display = "block";
    }


    let total = 0;
    let totalItems = 0;


    cart.forEach(
        function (item, index) {

            const price =
                Number(item.price) || 0;

            const quantity =
                Number(item.quantity) || 1;


            total +=
                price * quantity;

            totalItems +=
                quantity;


            const cartItem =
                document.createElement("div");

            cartItem.className =
                "cart-item";


            cartItem.innerHTML = `

                <div class="cart-item-image">
                    ${picture(
                        item.image,
                        item.name
                    )}
                </div>

                <div class="cart-item-info">

                    <h3>
                        ${esc(item.name)}
                    </h3>

                    <p>
                        ${price.toLocaleString()} ETB
                    </p>

                    <p>
                        Quantity: ${quantity}
                    </p>

                </div>

                <button
                    class="remove-button"
                    onclick="removeFromCart(${index})"
                    data-i18n="remove"
                >
                    Remove
                </button>

            `;


            cartItems.appendChild(
                cartItem
            );


            /* Language support */

            if (typeof t === "function") {

                const removeButton =
                    cartItem.querySelector(
                        "[data-i18n]"
                    );

                if (removeButton) {

                    removeButton.textContent =
                        t(
                            removeButton.dataset.i18n
                        );

                }

            }

        }
    );


    /* Total number of items */

    if (itemCount) {

        itemCount.textContent =
            totalItems;

    }


    /* Total price */

    if (cartTotal) {

        cartTotal.textContent =
            total.toLocaleString() +
            " ETB";

    }

}


// =========================
// REMOVE ITEM
// =========================

function removeFromCart(index) {

    if (
        index < 0 ||
        index >= cart.length
    ) {
        return;
    }


    cart.splice(
        index,
        1
    );


    localStorage.setItem(
        "jujuCart",
        JSON.stringify(cart)
    );


    displayCart();

}


// =========================
// DISPLAY WHEN PAGE LOADS
// =========================

displayCart();