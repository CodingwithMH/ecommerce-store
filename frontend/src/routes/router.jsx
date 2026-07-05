import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Login from "../pages/Login";
import LandingPage from "../pages/LandingPage";
import Shop from "../pages/Shop";
import Signup from "../pages/Singup";
import Wishlist from "../pages/Wishlist";
import VerifyEmail from "../pages/VerifyEmail";
import Checkout from "../pages/Checkout";
import Profile from "../pages/Profile";
import ProductsPage from "../pages/ProductsPage";
import ProductDetails from "../pages/ProductDetails";
import CategoriesPage from "../pages/CategoriesPage";
import ProductDetailPage from "../pages/ProductDetailPage";
import OrdersPage from "../pages/OrdersPage";
import AdminLayout from "../layouts/AdminLayout";
import VendorsPage from "../pages/VendorsPage";
import { useSelector } from "react-redux";
import CouponsPage from "../pages/CouponsPage";

// const {user} = useSelector((state)=>state.user);
const router = createBrowserRouter([
    {
        element: <MainLayout />,
        path:"/",
        children: [
            {
                path:"",
                element: <LandingPage />
            },
            {
                path:"shop",
                element: <Shop />
            },
            {
                path:"login",
                element: <Login />
            },
            {
                path:"signup",
                element: <Signup />
            },
            {
                path:"wishlist",
                element:<Wishlist />
            },
            {
                path: "verify-email",
                element: <VerifyEmail />
            },
            {
                path:"profile",
                element: <Profile />
            },
            {
                path: "checkout",
                element: <Checkout />
            },
            {
                path: "products/:id",
                element: <ProductDetails />
            },
        ]
    },
    {
        element: <AdminLayout />,
        path:"/admin",
        children:[
            {
                path:"products",
                element: <ProductsPage />
            },
            {
                path:"categories",
                element: <CategoriesPage />
            },
            {
                path:"products/:id",
                element: <ProductDetailPage />
            },
            {
                path:"orders",
                element: <OrdersPage />
            },
            {
                path:"vendors",
                element: <VendorsPage />
            },
            {
                path:"coupons",
                element: <CouponsPage />
            },
        ]
    }
]);
export default router;