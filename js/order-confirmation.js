// ======================================
// JUJU'S BRAND CLOTHING
// ORDER CONFIRMATION
// ======================================


// Get the saved order
const order = JSON.parse(
    localStorage.getItem("jujuLastOrder")
);


// Get elements from the page
const orderNumberElement =
    document.getElementById("orderNumber");

const confirmationDetails =
    document.getElementById("confirmationDetails");

const copyOrderButton =
    document.getElementById("copyOrderButton");

const telegramOrderButton =
    document.getElementById("telegramOrderButton");


// ======================================
// CHECK IF ORDER EXISTS
// ======================================

if (!order) {

    confirmationDetails.innerHTML = `
        <p>
            No recent order was found.
        </p>
    `;

    if (telegramOrderButton) {
        telegramOrderButton.style.display = "none";
    }

}


// ======================================
// DISPLAY ORDER
// ======================================

else {

    // Show order number
    orderNumberElement.textContent =
        order.orderNumber;


    // Products
    let productsHTML = "";


    order.items.forEach(function(item) {

        const quantity =
            Number(item.quantity) || 1;

        const price =
            Number(item.price) || 0;

        const itemTotal =
            price * quantity;


        productsHTML += `
            <div class="confirmation-product">

                <div>
                    <strong>
                        ${escapeHTML(item.name)}
                    </strong>

                    <span>
                        × ${quantity}
                    </span>
                </div>

                <strong>
                    ${itemTotal.toLocaleString()} ETB
                </strong>

            </div>
        `;

    });


    // Customer Telegram
    const telegramUsername =
        order.customer.telegram
            ? escapeHTML(order.customer.telegram)
            : "Not provided";


    // Delivery note
    const deliveryNote =
        order.delivery.note
            ? escapeHTML(order.delivery.note)
            : "None";


    // Display everything
    confirmationDetails.innerHTML = `

        <div class="confirmation-section">

            <h3>👤 Customer</h3>

            <p>
                <strong>Name:</strong>
                ${escapeHTML(order.customer.name)}
            </p>

            <p>
                <strong>Phone:</strong>
                ${escapeHTML(order.customer.phone)}
            </p>

            <p>
                <strong>Telegram:</strong>
                ${telegramUsername}
            </p>

        </div>


        <div class="confirmation-section">

            <h3>📦 Products</h3>

            ${productsHTML}

        </div>


        <div class="confirmation-section">

            <h3>📍 Delivery</h3>

            <p>
                <strong>City:</strong>
                ${escapeHTML(order.delivery.city)}
            </p>

            <p>
                <strong>Area:</strong>
                ${escapeHTML(order.delivery.area)}
            </p>

            <p>
                <strong>Address:</strong>
                ${escapeHTML(order.delivery.address)}
            </p>

            <p>
                <strong>Note:</strong>
                ${deliveryNote}
            </p>

        </div>


        <div class="confirmation-section">

            <h3>💳 Payment</h3>

            <p>
                ${escapeHTML(order.payment)}
            </p>

        </div>


        <div class="confirmation-total">

            <span>Total</span>

            <strong>
                ${Number(order.total).toLocaleString()} ETB
            </strong>

        </div>

    `;


    // ======================================
    // CREATE TELEGRAM MESSAGE
    // ======================================

    let telegramMessage = "";

    telegramMessage +=
        "🛍️ JUJU'S BRAND CLOTHING\n";

    telegramMessage +=
        "━━━━━━━━━━━━━━━━━━\n";

    telegramMessage +=
        `📋 Order Number: ${order.orderNumber}\n\n`;


    telegramMessage +=
        "👤 CUSTOMER\n";

    telegramMessage +=
        `Name: ${order.customer.name}\n`;

    telegramMessage +=
        `Phone: ${order.customer.phone}\n`;


    if (order.customer.telegram) {

        telegramMessage +=
            `Telegram: ${order.customer.telegram}\n`;

    }


    telegramMessage += "\n";


    telegramMessage +=
        "📦 PRODUCTS\n";


    order.items.forEach(function(item) {

        const quantity =
            Number(item.quantity) || 1;

        telegramMessage +=
            `• ${item.name} × ${quantity}\n`;

    });


    telegramMessage += "\n";


    telegramMessage +=
        `💰 TOTAL: ${Number(order.total).toLocaleString()} ETB\n\n`;


    telegramMessage +=
        "📍 DELIVERY\n";

    telegramMessage +=
        `City: ${order.delivery.city}\n`;

    telegramMessage +=
        `Area: ${order.delivery.area}\n`;

    telegramMessage +=
        `Address: ${order.delivery.address}\n`;


    if (order.delivery.note) {

        telegramMessage +=
            `Note: ${order.delivery.note}\n`;

    }


    telegramMessage += "\n";


    telegramMessage +=
        "💳 PAYMENT\n";

    telegramMessage +=
        `${order.payment}\n\n`;


    telegramMessage +=
        "Please confirm this order.";


    // ======================================
    // TELEGRAM BUTTON
    // ======================================

    if (telegramOrderButton) {

        const telegramURL =
            "https://t.me/Mhiiret?text=" +
            encodeURIComponent(
                telegramMessage
            );


        telegramOrderButton.href =
            telegramURL;

    }


    // ======================================
    // COPY ORDER
    // ======================================

    if (copyOrderButton) {

        copyOrderButton.addEventListener(
            "click",
            async function() {

                try {

                    await navigator.clipboard.writeText(
                        telegramMessage
                    );


                    const originalText =
                        copyOrderButton.textContent;


                    copyOrderButton.textContent =
                        "✓ Copied!";


                    setTimeout(
                        function() {

                            copyOrderButton.textContent =
                                originalText;

                        },
                        2000
                    );

                }

                catch (error) {

                    alert(
                        "Could not copy the order details."
                    );

                }

            }
        );

    }

}


// ======================================
// SECURITY
// ======================================

function escapeHTML(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}