import { configureStore } from "@reduxjs/toolkit";
import productReducer from './product/productSlice'
import cartReducer from './cart/cartSlice'
import userReducer from './user/userSlice'
import wishlistReducer from './wishlist/wishlistSlice'
import categoryReducer from './category/categorySlice'
import orderReducer from './orders/orderSlice'
import vendorReducer from './vendors/vendorSlice'
import couponReducer from './coupons/couponSlice'
import returnReducer from './returns/returnSlice'
import reviewReducer from './reviews/reviewSlice'
import { combineReducers } from "@reduxjs/toolkit";
const rootReducer = combineReducers({
  products: productReducer,
  cart:cartReducer,
  user:userReducer,
  wishlist: wishlistReducer,
  category: categoryReducer,
  orders: orderReducer,
  vendors: vendorReducer,
  coupons: couponReducer,
  returns: returnReducer,
  reviews: returnReducer,
})
const store=configureStore({
    reducer: rootReducer
})
export default store