const express = require("express");
const app = express();
require("dotenv").config();
const cookieParser = require("cookie-parser");
const cors = require("cors");

app.use(express.json());
app.use(cookieParser());

app.use(cors({
    origin: [
            "http://localhost:5173",
        ],
    methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"]
}));


const {connectToDb} = require("./utils/db");
connectToDb();

app.use("/api/auth", require("./router/users.js"));
app.use("/api/cart", require("./router/cart.js"));
app.use("/api/vendors", require("./router/vendors.js"));
app.use("/api/products", require("./router/products.js"));
app.use("/api/category", require("./router/category.js"));
app.use("/api/addresses", require("./router/addresses.js"));
app.use("/api/coupons", require("./router/coupons.js"));
app.use("/api/orders", require("./router/orders.js"));
app.use("/api/returns", require("./router/returns.js"));
app.use("/api/reviews", require("./router/reviews.js"));
app.use("/api/vendors", require("./router/vendors.js"));
app.use("/api/wishlist", require("./router/wishlist.js"));

app.get("/", (req, res) => {
    res.send("Hello World! Backend is running ...");
});

const port = 5000;
app.listen(port, () => {
    console.log('App is running on port: ', port);
});