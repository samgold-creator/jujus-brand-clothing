const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

const PORT = process.env.PORT || 3000;

const USERS = {
    samuel: process.env.JUJU_SAMUEL_PASSWORD,
    sister: process.env.JUJU_SISTER_PASSWORD
};

const ROOT = __dirname;

const DATA = path.join(ROOT, "data", "products.json");
const ORDERS = path.join(ROOT, "data", "orders.json");
const RECEIPTS = path.join(ROOT, "data", "receipts");

fs.mkdirSync(path.dirname(ORDERS), { recursive: true });
fs.mkdirSync(RECEIPTS, { recursive: true });

if (!fs.existsSync(ORDERS)) {
    fs.writeFileSync(ORDERS, "[]", "utf8");
}

const sessions = new Map();

/* =========================
   PRODUCTS
========================= */

function products() {
    try {
        return JSON.parse(
            fs.readFileSync(DATA, "utf8")
        );
    } catch {
        return [];
    }
}

/* =========================
   ORDERS
========================= */

function orders() {
    try {
        return JSON.parse(
            fs.readFileSync(ORDERS, "utf8")
        );
    } catch {
        return [];
    }
}

function saveOrders(items) {
    fs.writeFileSync(
        ORDERS,
        JSON.stringify(items, null, 2),
        "utf8"
    );
}

function save(items) {
    fs.writeFileSync(
        DATA,
        JSON.stringify(items, null, 2),
        "utf8"
    );
}

/* =========================
   RESPONSE
========================= */

function send(
    res,
    status,
    data,
    type = "application/json"
) {
    res.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });

    res.end(
        typeof data === "string"
            ? data
            : JSON.stringify(data)
    );
}

/* =========================
   ADMIN SESSION
========================= */

function token(req) {
    const match =
        (req.headers.cookie || "")
            .match(/juju_admin=([^;]+)/);

    return match ? match[1] : "";
}

function admin(req) {
    return sessions.has(token(req));
}

/* =========================
   READ JSON
========================= */

function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = "";

        req.on("data", chunk => {
            data += chunk;

            if (data.length > 12 * 1024 * 1024) {
                reject(new Error("Request too large"));
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(
                    data
                        ? JSON.parse(data)
                        : {}
                );
            } catch {
                reject(
                    new Error("Invalid JSON")
                );
            }
        });

        req.on("error", reject);
    });
}

/* =========================
   FILE TYPES
========================= */

const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".svg": "image/svg+xml"
};

/* =========================
   WEBSITE FILES
========================= */

function serve(req, res) {
    let pathname =
        decodeURIComponent(
            new URL(
                req.url,
                `http://${req.headers.host || "localhost"}`
            ).pathname
        );

    if (pathname === "/") {
        pathname = "/index.html";
    }

    if (
        pathname === "/admin" ||
        pathname === "/admin/"
    ) {
        pathname = "/admin.html";
    }

    const file =
        path.normalize(
            path.join(ROOT, pathname)
        );

    if (!file.startsWith(ROOT)) {
        return send(
            res,
            403,
            "Forbidden",
            "text/plain; charset=utf-8"
        );
    }

    fs.readFile(
        file,
        (err, data) => {
            if (err) {
                return send(
                    res,
                    404,
                    "Not found",
                    "text/plain; charset=utf-8"
                );
            }

            res.writeHead(200, {
                "Content-Type":
                    mime[
                        path.extname(file)
                            .toLowerCase()
                    ] ||
                    "application/octet-stream"
            });

            res.end(data);
        }
    );
}

/* =========================
   SERVER
========================= */

const server =
    http.createServer(
        async (req, res) => {

            const url =
                new URL(
                    req.url,
                    `http://${req.headers.host || "localhost"}`
                );

            try {

                /* =========================
                   LOGIN
                ========================= */

                if (
                    req.method === "POST" &&
                    url.pathname === "/api/login"
                ) {

                    const data =
                        await readBody(req);

                    const username =
                        String(
                            data.username || ""
                        );

                    const password =
                        String(
                            data.password || ""
                        );

                    if (
                        !USERS[username] ||
                        USERS[username] !== password
                    ) {
                        return send(
                            res,
                            401,
                            {
                                ok: false,
                                message:
                                    "Incorrect username or password."
                            }
                        );
                    }

                    const session =
                        crypto
                            .randomBytes(32)
                            .toString("hex");

                    sessions.set(
                        session,
                        username
                    );

                    res.writeHead(200, {
                        "Content-Type":
                            "application/json",

                        "Set-Cookie":
                            `juju_admin=${session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400`,

                        "Cache-Control":
                            "no-store"
                    });

                    return res.end(
                        JSON.stringify({
                            ok: true,
                            username
                        })
                    );
                }

                /* =========================
                   LOGOUT
                ========================= */

                if (
                    req.method === "POST" &&
                    url.pathname === "/api/logout"
                ) {

                    sessions.delete(
                        token(req)
                    );

                    res.writeHead(200, {
                        "Content-Type":
                            "application/json",

                        "Set-Cookie":
                            "juju_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"
                    });

                    return res.end(
                        JSON.stringify({
                            ok: true
                        })
                    );
                }

                /* =========================
                   PUBLIC PRODUCTS
                ========================= */

                if (
                    req.method === "GET" &&
                    url.pathname === "/api/products"
                ) {
                    return send(
                        res,
                        200,
                        products()
                    );
                }

                /* =========================
                   CUSTOMER ORDERS
                ========================= */

                if (
                    req.method === "POST" &&
                    url.pathname === "/api/orders"
                ) {

                    const data =
                        await readBody(req);

                    if (
                        !data.orderNumber ||
                        !data.customer ||
                        !Array.isArray(data.items)
                    ) {
                        return send(
                            res,
                            400,
                            {
                                ok: false,
                                message:
                                    "Incomplete order."
                            }
                        );
                    }

                    const list = orders();

                    if (
                        list.some(
                            o =>
                                o.orderNumber ===
                                data.orderNumber
                        )
                    ) {
                        return send(
                            res,
                            409,
                            {
                                ok: false,
                                message:
                                    "This order already exists."
                            }
                        );
                    }

                    /* =========================
                       PAYMENT RECEIPT
                    ========================= */

                    let receipt = null;

                    if (
                        data.receipt &&
                        data.receipt.dataUrl
                    ) {

                        const match =
                            String(
                                data.receipt.dataUrl
                            ).match(
                                /^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,(.+)$/
                            );

                        if (!match) {
                            return send(
                                res,
                                400,
                                {
                                    ok: false,
                                    message:
                                        "Invalid receipt file."
                                }
                            );
                        }

                        const ext =
                            match[1] ===
                            "application/pdf"
                                ? "pdf"
                                : (
                                    match[1]
                                        .split("/")[1] ===
                                    "jpeg"
                                        ? "jpg"
                                        : match[1]
                                            .split("/")[1]
                                );

                        const safe =
                            String(
                                data.orderNumber
                            ).replace(
                                /[^a-zA-Z0-9_-]/g,
                                "_"
                            );

                        const filename =
                            safe +
                            "_receipt." +
                            ext;

                        fs.writeFileSync(
                            path.join(
                                RECEIPTS,
                                filename
                            ),
                            Buffer.from(
                                match[2],
                                "base64"
                            )
                        );

                        receipt = {
                            filename,
                            originalName:
                                String(
                                    data.receipt.name ||
                                    filename
                                ),
                            type:
                                match[1]
                        };
                    }

                    /* =========================
                       SAVE ORDER
                    ========================= */

                    const saved = {
                        ...data,

                        receipt,

                        status: "new",

                        paymentStatus:
                            "pending",

                        createdAt:
                            new Date().toISOString()
                    };

                    delete saved.receiptData;

                    list.push(saved);

                    saveOrders(list);

                    return send(
                        res,
                        201,
                        {
                            ok: true,
                            orderNumber:
                                saved.orderNumber
                        }
                    );
                }

                /* =========================
                   RECEIPT VIEW
                ========================= */

                if (
                    req.method === "GET" &&
                    url.pathname.startsWith(
                        "/api/receipts/"
                    )
                ) {

                    if (!admin(req)) {
                        return send(
                            res,
                            401,
                            {
                                ok: false,
                                message:
                                    "Admin login required."
                            }
                        );
                    }

                    const filename =
                        path.basename(
                            decodeURIComponent(
                                url.pathname
                                    .split("/")
                                    .pop()
                            )
                        );

                    const file =
                        path.join(
                            RECEIPTS,
                            filename
                        );

                    if (
                        !fs.existsSync(file)
                    ) {
                        return send(
                            res,
                            404,
                            "Receipt not found.",
                            "text/plain; charset=utf-8"
                        );
                    }

                    const ext =
                        path.extname(file)
                            .toLowerCase();

                    let type =
                        "image/jpeg";

                    if (ext === ".pdf") {
                        type =
                            "application/pdf";
                    }

                    if (ext === ".png") {
                        type =
                            "image/png";
                    }

                    if (ext === ".webp") {
                        type =
                            "image/webp";
                    }

                    res.writeHead(200, {
                        "Content-Type":
                            type,
                        "Cache-Control":
                            "no-store",
                        "X-Content-Type-Options":
                            "nosniff"
                    });

                    return fs
                        .createReadStream(file)
                        .pipe(res);
                }

                /* =========================
                   PROTECT ADMIN API
                ========================= */

                if (
                    url.pathname.startsWith(
                        "/api/admin/"
                    ) &&
                    !admin(req)
                ) {
                    return send(
                        res,
                        401,
                        {
                            ok: false,
                            message:
                                "Admin login required."
                        }
                    );
                }

                /* =========================
                   CURRENT ADMIN
                ========================= */

                if (
                    req.method === "GET" &&
                    url.pathname === "/api/admin/me"
                ) {
                    return send(
                        res,
                        200,
                        {
                            ok: true,
                            username:
                                sessions.get(
                                    token(req)
                                )
                        }
                    );
                }

                /* =========================
                   ADMIN PRODUCTS - GET
                ========================= */

                if (
                    req.method === "GET" &&
                    url.pathname ===
                        "/api/admin/products"
                ) {
                    return send(
                        res,
                        200,
                        products()
                    );
                }

                /* =========================
                   ADMIN PRODUCTS - ADD
                ========================= */

                if (
                    req.method === "POST" &&
                    url.pathname ===
                        "/api/admin/products"
                ) {

                    const data =
                        await readBody(req);

                    const name =
                        String(
                            data.name || ""
                        ).trim();

                    const category =
                        String(
                            data.category ||
                            "other"
                        ).trim();

                    const price =
                        Number(data.price);

                    const image =
                        String(
                            data.image || ""
                        ).trim();

                    if (
                        !name ||
                        !Number.isFinite(price) ||
                        price < 0
                    ) {
                        return send(
                            res,
                            400,
                            {
                                ok: false,
                                message:
                                    "Enter a valid product name and price."
                            }
                        );
                    }

                    const list =
                        products();

                    const item = {
                        id:
                            "p_" +
                            Date.now()
                                .toString(36) +
                            crypto
                                .randomBytes(3)
                                .toString("hex"),

                        name,
                        category,
                        price,
                        image,
                        inStock: true
                    };

                    list.push(item);

                    save(list);

                    return send(
                        res,
                        201,
                        item
                    );
                }

                /* =========================
                   ADMIN PRODUCTS - EDIT
                ========================= */

                if (
                    req.method === "PATCH" &&
                    url.pathname.startsWith(
                        "/api/admin/products/"
                    )
                ) {

                    const id =
                        decodeURIComponent(
                            url.pathname
                                .split("/")
                                .pop()
                        );

                    const data =
                        await readBody(req);

                    const list =
                        products();

                    const item =
                        list.find(
                            p =>
                                p.id === id
                        );

                    if (!item) {
                        return send(
                            res,
                            404,
                            {
                                ok: false,
                                message:
                                    "Product not found."
                            }
                        );
                    }

                    if (
                        data.name !== undefined
                    ) {
                        item.name =
                            String(
                                data.name
                            ).trim();
                    }

                    if (
                        data.category !==
                        undefined
                    ) {
                        item.category =
                            String(
                                data.category
                            ).trim();
                    }

                    if (
                        data.price !==
                            undefined &&
                        Number.isFinite(
                            Number(data.price)
                        )
                    ) {
                        item.price =
                            Number(
                                data.price
                            );
                    }

                    if (
                        data.image !==
                        undefined
                    ) {
                        item.image =
                            String(
                                data.image
                            );
                    }

                    if (
                        data.inStock !==
                        undefined
                    ) {
                        item.inStock =
                            Boolean(
                                data.inStock
                            );
                    }

                    save(list);

                    return send(
                        res,
                        200,
                        item
                    );
                }

                /* =========================
                   ADMIN PRODUCTS - DELETE
                ========================= */

                if (
                    req.method === "DELETE" &&
                    url.pathname.startsWith(
                        "/api/admin/products/"
                    )
                ) {

                    const id =
                        decodeURIComponent(
                            url.pathname
                                .split("/")
                                .pop()
                        );

                    const list =
                        products();

                    const next =
                        list.filter(
                            p =>
                                p.id !== id
                        );

                    if (
                        next.length ===
                        list.length
                    ) {
                        return send(
                            res,
                            404,
                            {
                                ok: false,
                                message:
                                    "Product not found."
                            }
                        );
                    }

                    save(next);

                    return send(
                        res,
                        200,
                        {
                            ok: true
                        }
                    );
                }

                /* =========================
                   ADMIN ORDERS - GET
                ========================= */

                if (
                    req.method === "GET" &&
                    url.pathname ===
                        "/api/admin/orders"
                ) {
                    return send(
                        res,
                        200,
                        orders()
                    );
                }

                /* =========================
                   ADMIN ORDERS - UPDATE
                ========================= */

                if (
                    req.method === "PATCH" &&
                    url.pathname.startsWith(
                        "/api/admin/orders/"
                    )
                ) {

                    const id =
                        decodeURIComponent(
                            url.pathname
                                .split("/")
                                .pop()
                        );

                    const data =
                        await readBody(req);

                    const list =
                        orders();

                    const item =
                        list.find(
                            o =>
                                o.orderNumber === id
                        );

                    if (!item) {
                        return send(
                            res,
                            404,
                            {
                                ok: false,
                                message:
                                    "Order not found."
                            }
                        );
                    }

                    if (
                        data.status !==
                        undefined
                    ) {
                        item.status =
                            String(
                                data.status
                            );
                    }

                    if (
                        data.paymentStatus !==
                        undefined
                    ) {
                        item.paymentStatus =
                            String(
                                data.paymentStatus
                            );
                    }

                    saveOrders(list);

                    return send(
                        res,
                        200,
                        item
                    );
                }

                /* =========================
                   ADMIN ORDERS - DELETE
                ========================= */

                if (
                    req.method === "DELETE" &&
                    url.pathname.startsWith(
                        "/api/admin/orders/"
                    )
                ) {

                    const id =
                        decodeURIComponent(
                            url.pathname
                                .split("/")
                                .pop()
                        );

                    const list =
                        orders();

                    const item =
                        list.find(
                            order =>
                                order.orderNumber ===
                                id
                        );

                    if (!item) {
                        return send(
                            res,
                            404,
                            {
                                ok: false,
                                message:
                                    "Order not found."
                            }
                        );
                    }

                    const next =
                        list.filter(
                            order =>
                                order.orderNumber !==
                                id
                        );

                    /* Delete associated receipt too */

                    if (
                        item.receipt &&
                        item.receipt.filename
                    ) {

                        const receiptFile =
                            path.join(
                                RECEIPTS,
                                path.basename(
                                    item.receipt.filename
                                )
                            );

                        if (
                            fs.existsSync(
                                receiptFile
                            )
                        ) {
                            fs.unlinkSync(
                                receiptFile
                            );
                        }
                    }

                    saveOrders(next);

                    return send(
                        res,
                        200,
                        {
                            ok: true,
                            message:
                                "Order deleted."
                        }
                    );
                }

                /* =========================
                   NORMAL WEBSITE
                ========================= */

                return serve(
                    req,
                    res
                );

            } catch (error) {

                console.error(error);

                return send(
                    res,
                    500,
                    {
                        ok: false,
                        message:
                            "Server error."
                    }
                );
            }
        }
    );
    
app.get('/google3575126bfba1983c.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'google3575126bfba1983c.html'));
});


/* =========================
   START SERVER
========================= */

server.listen(
    PORT,
    () => {
        console.log(
            `Juju's Brand Clothing running at http://localhost:${PORT}`
        );

        console.log(
            `Admin panel: http://localhost:${PORT}/admin.html`
        );
    }
);