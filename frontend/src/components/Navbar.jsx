import { Link, useLocation } from "react-router-dom";
import {
  Search,
  ShoppingCart,
  ChevronDown,
  LogOut,
  User,
  Heart,
  LayoutDashboard,
} from "lucide-react";
import { useContext, useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import { useDispatch, useSelector } from "react-redux";
import FiltersContext from "../contexts/FiltersContext";
import { fetchWishlist } from "../store/wishlist/wishlistSlice";
import { logoutUser } from "../store/user/userSlice";

const Navbar = () => {
  const location = useLocation();
  const dispatch = useDispatch();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showDropdown1, setShowDropdown1] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // FIXED: Destructure the correct values exposed by FiltersProvider
  const { setDraftFilters, setAppliedFilters, initialFilters } =
    useContext(FiltersContext);

  const [wishlistLength, setWishlistLength] = useState(0);
  const { totalQuantity } = useSelector((state) => state.cart);
  const { wishlisted_products } = useSelector((state) => state.wishlist);
  const { user } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  useEffect(() => {
    setWishlistLength(wishlisted_products?.length || 0);
  }, [wishlisted_products]);

  // Helper function to update filters cleanly
  const handleFilterChange = (categoryArray) => {
    const updated = { ...initialFilters, categories: categoryArray };
    setDraftFilters(updated);
    setAppliedFilters(updated);
  };

  return (
    <>
      <header className="bg-[#ebeb56] px-6 py-2 sticky max-w-screen z-20 top-0">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <img
              src="./logo.svg"
              alt="Logo"
              className="[@media(max-width:460px)]:w-[120px] w-[150px]"
            />
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-black font-medium hover:opacity-80">
              Home
            </Link>
            <Link
              to="/shop"
              onClick={() => handleFilterChange([])}
              className="text-black font-medium hover:opacity-80"
            >
              Shop
            </Link>

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShowDropdown(true)}
              onMouseLeave={() => setShowDropdown(false)}
            >
              <div className="flex items-center gap-1 cursor-pointer text-black font-medium hover:opacity-80">
                Categories <ChevronDown size={16} />
              </div>

              <div
                className={`absolute top-[100%] overflow-hidden left-0 transition-all bg-white text-black rounded-lg shadow-md z-20 w-40 ${
                  showDropdown ? "py-2" : "h-0"
                }`}
              >
                {["Electronics", "Men", "Women", "Kids", "Accessories"].map(
                  (item, ind) => (
                    <Link
                      key={ind}
                      to="/shop"
                      onClick={() => handleFilterChange([item])}
                      className="block px-4 py-2 hover:bg-gray-100"
                    >
                      {item}
                    </Link>
                  ),
                )}
              </div>
            </div>
          </nav>

          {/* Mobile Search */}
          <div className="relative md:hidden">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#535353]" />
            <input
              type="text"
              placeholder="Search products..."
              className="bg-white border-none pl-12 pr-4 py-2 rounded-lg text-[#313131] placeholder:text-[#535353] [@media(max-width:460px)]:w-36 [@media(max-width:460px)]:text-sm w-64"
            />
          </div>

          {/* Right side actions */}
          <div className="md:flex items-center gap-4 hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#535353]" />
              <input
                type="text"
                placeholder="Search products..."
                className="bg-white border-none pl-12 pr-4 py-2 rounded-lg text-[#313131] placeholder:text-[#535353] w-64"
              />
            </div>

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative text-black hover:opacity-80 transition-opacity"
            >
              <ShoppingCart className="w-6 h-6" />
              {totalQuantity >= 0 && (
                <span className="absolute -top-2 -right-2 bg-[#313131] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {totalQuantity > 9 ? "9+" : totalQuantity}
                </span>
              )}
            </button>

            {user && (
              <Link
                to="/wishlist"
                className="relative text-black hover:opacity-80 transition-opacity"
              >
                <Heart className="w-6 h-6" />
                {wishlistLength >= 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#313131] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {wishlistLength > 9 ? "9+" : wishlistLength}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              <div
                className="relative"
                onClick={() => setShowDropdown1((prev) => !prev)}
              >
                <div className="flex items-center gap-1 cursor-pointer text-black font-medium hover:opacity-80">
                  <User className="w-6 h-6 text-black cursor-pointer hover:opacity-80" />
                </div>

                <div
                  className={`absolute top-[100%] overflow-hidden right-0 transition-all bg-white text-black rounded-lg shadow-md z-20 w-40 ${
                    showDropdown1 ? "py-2" : "h-0"
                  }`}
                >
                  <Link
                    to="/profile"
                    className="flex gap-2 px-4 py-2 hover:bg-gray-100 items-center"
                  >
                    <User size={18} />
                    Profile
                  </Link>
                  {user.is_admin && (
                    <Link
                      to="/admin"
                      className="flex gap-2 px-4 py-2 hover:bg-gray-100 items-center"
                    >
                      <LayoutDashboard size={18} />
                      Dashboard
                    </Link>
                  )}
                  <button
                    onClick={() => dispatch(logoutUser())}
                    className="flex gap-2 w-full text-left px-4 py-2 hover:bg-gray-100 items-center"
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                </div>
              </div>
            ) : location.pathname === "/login" ? (
              <Link
                to="/signup"
                className="bg-white text-black hover:bg-gray-100 px-6 py-2 rounded-lg font-medium"
              >
                Register
              </Link>
            ) : (
              <Link
                to="/login"
                className="bg-white text-black hover:bg-gray-100 px-6 py-2 rounded-lg font-medium"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </header>
      <Sidebar isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
};

export default Navbar;
