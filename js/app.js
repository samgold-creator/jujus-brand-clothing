// =========================
// JUJU'S BRAND CLOTHING
// CHECKOUT & ORDER SYSTEM
// =========================

const checkoutItems =
    document.getElementById("checkoutItems");

const checkoutTotal =
    document.getElementById("checkoutTotal");

const checkoutForm =
    document.getElementById("checkoutForm");

let cart = JSON.parse(
    localStorage.getItem("jujuCart")
) || [];


// =========================
// DISPLAY CHECKOUT
// =========================

function displayCheckout() {

    if (!checkoutItems || !checkoutTotal) {
        return;
    }

    if (cart.length === 0) {

        checkoutItems.innerHTML = `
            <p>
                Your cart is empty.
                <a href="products.html">Go shopping</a>
            </p>
        `;

        checkoutTotal.textContent = "0 ETB";

        return;
    }


    checkoutItems.innerHTML = "";

    let total = 0;


    cart.forEach(function(item) {

        const price = Number(item.price) || 0;

        total += price;

        const product =
            document.createElement("div");

        product.className = "checkout-product";

        product.innerHTML = `
            <span class="checkout-product-name">
                ${escapeHTML(item.name)}
            </span>

            <span class="checkout-product-price">
                ${price.toLocaleString()} ETB
            </span>
        `;

        checkoutItems.appendChild(product);

    });


    checkoutTotal.textContent =
        total.toLocaleString() + " ETB";
}


// =========================
// CREATE ORDER NUMBER
// =========================

function createOrderNumber() {

    const date = new Date();

    const year = date.getFullYear();

    const month =
        String(date.getMonth() + 1)
            .padStart(2, "0");

    const day =
        String(date.getDate())
            .padStart(2, "0");

    const random =
        Math.floor(1000 + Math.random() * 9000);

    return `JJC-${year}${month}${day}-${random}`;
}


// =========================
// ESCAPE HTML
// =========================

function escapeHTML(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// =========================
// CREATE TELEGRAM MESSAGE
// =========================

function createTelegramMessage(order) {

    let message = "";

    message += "🛍️ JUJU'S BRAND CLOTHING\n";
    message += "━━━━━━━━━━━━━━━━━━\n";
    message += `📋 Order: ${order.orderNumber}\n\n`;

    message += "👤 CUSTOMER\n";
    message += `Name: ${order.customer.name}\n`;
    message += `Phone: ${order.customer.phone}\n`;

    if (order.customer.telegram) {
        message +=
            `Telegram: ${order.customer.telegram}\n`;
    }

    message += "\n";

    message += "📦 PRODUCTS\n";

    order.items.forEach(function(item) {

        message +=
            `• ${item.name} × ${item.quantity}\n`;

    });

    message += "\n";

    message += `💰 TOTAL: ${order.total.toLocaleString()} ETB\n\n`;

    message += "📍 DELIVERY\n";
    message += `City: ${order.delivery.city}\n`;
    message += `Area: ${order.delivery.area}\n`;
    message += `Address: ${order.delivery.address}\n`;

    if (order.delivery.note) {

        message +=
            `Note: ${order.delivery.note}\n`;

    }

    message += "\n";

    message += "💳 PAYMENT\n";
    message += `${order.payment}\n\n`;

    message += "Please confirm this order.";

    return message;
}


// =========================
// PAYMENT PROOF HELPERS
// =========================
async function readReceiptFile(file) {
    if (!file) return null;
    if (file.size > 5 * 1024 * 1024) throw new Error("Receipt must be 5 MB or smaller.");
    return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, type: file.type, size: file.size, dataUrl: reader.result });
        reader.onerror = () => reject(new Error("Could not read the receipt file."));
        reader.readAsDataURL(file);
    });
}

// =========================
// PLACE ORDER
// =========================

if (checkoutForm) {

    checkoutForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();


            if (cart.length === 0) {

                alert(
                    "Your cart is empty. Please add a product first."
                );

                return;
            }


            // Customer information

            const getValue = id => (document.getElementById(id)?.value || "").trim();
            const name = getValue("fullName");

            const phone = getValue("phone");

            const telegram = getValue("telegram");


            // Delivery information

            const city = getValue("city");

            const area = getValue("area");

            const address = getValue("address");

            const deliveryNote = getValue("deliveryNote");


            // Payment

            const selectedPayment =
                document.querySelector(
                    'input[name="payment"]:checked'
                );


            if (!selectedPayment) {

                alert(
                    "Please choose a payment method."
                );

                return;
            }


            const payment =
                selectedPayment.value;

            const paymentReference = getValue("paymentReference");
            const receiptInput = document.getElementById("paymentReceipt");
            const receiptFile = receiptInput?.files?.[0] || null;
            if (payment !== "Cash on Delivery" && !paymentReference) {
                alert("Please enter your transaction/reference number.");
                return;
            }
            if (payment !== "Cash on Delivery" && !receiptFile) {
                alert("Please upload your payment receipt.");
                return;
            }
            const receipt = await readReceiptFile(receiptFile);


            // Calculate total

            let total = 0;

            const orderItems = [];


            cart.forEach(function(item) {

                const price =
                    Number(item.price) || 0;

                const quantity =
                    Number(item.quantity) || 1;

                total += price * quantity;

                orderItems.push({

                    name: item.name,

                    price: price,

                    quantity: quantity

                });

            });


            // Create order

            const order = {

                orderNumber:
                    createOrderNumber(),

                date:
                    new Date().toISOString(),

                customer: {

                    name: name,

                    phone: phone,

                    telegram: telegram

                },

                delivery: {

                    city: city,

                    area: area,

                    address: address,

                    note: deliveryNote

                },

                payment: payment,
                paymentReference: paymentReference,
                receipt: receipt,

                items: orderItems,

                total: total

            };


            // Save order

            localStorage.setItem(
                "jujuLastOrder",
                JSON.stringify(order)
            );


            // Save order to the shop server before clearing the cart.
            let savedOnServer = false;
            try {
                const response = await fetch("/api/orders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(order)
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.ok) throw new Error(result.message || "Could not save the order.");
                savedOnServer = true;
            } catch (error) {
                alert("Your order was not saved. Please make sure the shop server is running and try again.\n\n" + error.message);
                return;
            }

            if (!savedOnServer) return;

            // Create Telegram message

            const telegramMessage =
                createTelegramMessage(order);


            // Save message

            localStorage.setItem(
                "jujuTelegramMessage",
                telegramMessage
            );


            // Clear cart

            localStorage.removeItem(
                "jujuCart"
            );


            // Go to confirmation page

            window.location.href =
                "order-confirmation.html";

        }
    );

}


// Display checkout

displayCheckout();
