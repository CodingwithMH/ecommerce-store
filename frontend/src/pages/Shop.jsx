import { useSearchParams } from "react-router-dom"
import { useContext, useEffect, useState } from "react"
import {
  Star,
  Grid3X3,
  List,
  ChevronLeft,
  ChevronRight,
  X,
  SlidersHorizontal,
} from "lucide-react"
import ProductCard from "../components/ProductCard"
import ProductListItem from "../components/ProductListItem"
import Footer from "../components/Footer"
import { useDispatch, useSelector } from "react-redux"
import FiltersContext from "../contexts/FiltersContext"
import { fetchAllProducts } from "../store/product/productSlice"

const Shop = () => {
  const dispatch = useDispatch()
  const { loading, products, error } = useSelector((state) => state.products)
  
  // Destructure according to your specific dual-state layout context
  const { draftFilters, setDraftFilters, appliedFilters, setAppliedFilters } = useContext(FiltersContext)
  
  const [viewMode, setViewMode] = useState("grid")
  const [showFilters, setShowFilters] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()

  // Safely grab categorical string arrays from your custom layout keys
  const activeCategories = appliedFilters?.categories || []
  const draftCategories = draftFilters?.categories || []

  // Fetch all basic listings on mount
  useEffect(() => {
    dispatch(fetchAllProducts())
  }, [dispatch])

  // Handles state mutated locally inside draft variants before explicitly submitting
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    setDraftFilters((prev) => {
      const updated = { ...prev }
      if (type === "checkbox") {
        const currentValues = updated[name] || []
        if (checked) {
          updated[name] = [...currentValues, value]
        } else {
          updated[name] = currentValues.filter((v) => v !== value)
        }
      } else if (type === "radio") {
        updated[name] = value
      }
      return updated
    })
  }

  // Action hook to commit draft values into the real filters view array
  const handleApplyFilters = () => {
    setAppliedFilters({ ...draftFilters, page: 1 })
    setSearchParams({ page: "1" }) // Reset to first page layout index
  }

  // Clear tracking handlers
  const handleClearFilters = () => {
    const cleared = { categories: [], priceRange: "", rating: "" }
    setDraftFilters(cleared)
    setAppliedFilters(cleared)
    setSearchParams({ page: "1" })
  }

  // --- Filter Processor Array Execution ---
  const filteredProducts = (products || []).filter((product) => {
    // 1. Categories Check
    if (activeCategories.length > 0) {
      const prodCat = product.category || product.categories?.[0]?.id || ""
      if (!activeCategories.includes(prodCat)) return false
    }

    // 2. Customer Rating Scale Evaluation
    if (appliedFilters?.rating) {
      if ((product.rating || 0) < parseInt(appliedFilters.rating)) return false
    }

    // 3. Conditional Pricing Limits Check
    if (appliedFilters?.priceRange) {
      const price = product.price || 0
      switch (appliedFilters.priceRange) {
        case "Under_Rs._500": return price < 500
        case "Under_Rs._1000": return price < 1000
        case "Under_Rs._2000": return price < 2000
        case "Under_Rs._5000": return price < 5000
        case "Above_Rs._5000": return price >= 5000
        default: return true
      }
    }
    return true
  })

  // Pagination processing allocations
  const currentPage = parseInt(searchParams.get("page")) || 1
  const itemsPerPage = 6
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = Math.min(startIndex + itemsPerPage, filteredProducts.length)
  const currentProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage)
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1

  const categoriesList = ['Kids', 'Electronics', 'Furniture', 'Men', 'Women', 'Accessories']

  return (
    <>
      <div className="min-h-screen bg-[#f6f6f6]">
        <div className="max-w-7xl mx-auto py-5">
          {/* Header Area */}
          <div className="mb-8 mx-4">
            <h1 className="text-2xl font-bold text-[#313131] mb-2">Search Results</h1>
            <p className="text-[#535353]">
              Showing {filteredProducts.length === 0 ? 0 : startIndex + 1}-{endIndex} of {filteredProducts.length} results
            </p>
          </div>

          <div className="flex gap-8 flex-wrap justify-center lg:flex-nowrap px-4">
            {/* Sidebar View Container */}
            {showFilters && (
              <div className="w-full md:w-80 flex-shrink-0">
                <div className="bg-white shadow-lg border border-gray-200 rounded-2xl sticky top-8">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-[#313131]">Filters</h2>
                      <button
                        onClick={() => setShowFilters(false)}
                        className="text-[#535353] hover:text-[#313131] p-1 rounded-md hover:bg-gray-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Category Checkboxes */}
                    <div className="mb-6">
                      <h3 className="font-semibold text-[#313131] mb-3">Categories</h3>
                      <div className="space-y-2">
                        {categoriesList.map((category) => (
                          <div key={category} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              name="categories"
                              value={category}
                              id={category}
                              checked={draftCategories.includes(category)}
                              onChange={handleChange}
                              className="w-4 h-4 text-[#e8e810] bg-[#eaea28] border-none rounded focus:ring-[#e8e810] focus:ring-2 cursor-pointer"
                            />
                            <label htmlFor={category} className="text-[#535353] text-sm cursor-pointer select-none">
                              {category}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Price Range Radios */}
                    <div className="mb-6">
                      <h3 className="font-semibold text-[#313131] mb-3">Price Range</h3>
                      <div className="space-y-2">
                        {["Under Rs. 500", "Under Rs. 1000", "Under Rs. 2000", "Under Rs. 5000", "Above Rs. 5000"].map((range) => (
                          <div key={range} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="priceRange"
                              id={range}
                              onChange={handleChange}
                              value={range.replaceAll(' ', '_')}
                              checked={draftFilters?.priceRange === range.replaceAll(' ', '_')}
                              className="w-4 h-4 text-[#e8e810] bg-[#eaea28] border-none focus:ring-[#e8e810] focus:ring-2 cursor-pointer"
                            />
                            <label htmlFor={range} className="text-[#535353] text-sm cursor-pointer select-none">
                              {range}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Customer Star Evaluation */}
                    <div className="mb-6">
                      <h3 className="font-semibold text-[#313131] mb-3">Customer Rating</h3>
                      <div className="space-y-2">
                        {[4, 3, 2, 1].map((rating) => (
                          <div key={rating} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="rating"
                              value={String(rating)}
                              id={`rating-${rating}`}
                              checked={draftFilters?.rating === String(rating)}
                              onChange={handleChange}
                              className="w-4 h-4 text-[#e8e810] bg-[#eaea28] border-none focus:ring-[#e8e810] focus:ring-2 cursor-pointer"
                            />
                            <label htmlFor={`rating-${rating}`} className="flex items-center gap-1 cursor-pointer select-none">
                              <div className="flex items-center">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-4 h-4 ${
                                      i < rating ? "text-[#e8e810] fill-current" : "text-gray-300"
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-[#535353] text-sm">& Up</span>
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions Panel */}
                    <div className="space-y-2 pt-2 border-t border-gray-100">
                      <button
                        onClick={handleApplyFilters}
                        className="w-full bg-[#e8e810] hover:bg-[#eaea28] text-[#313131] font-bold py-2.5 rounded-xl transition-colors text-sm"
                      >
                        Apply Filters
                      </button>
                      <button
                        onClick={handleClearFilters}
                        className="w-full border border-gray-300 hover:bg-gray-50 text-gray-600 font-medium py-2 rounded-xl transition-colors text-xs"
                      >
                        Clear All
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            )}

            {/* Main Section Content Grid */}
            <div className="flex-1 w-full">
              {/* Product Sub-Header Toolbar */}
              <div className="flex items-center justify-between mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center gap-4">
                  {!showFilters && (
                    <button
                      onClick={() => setShowFilters(true)}
                      className="flex items-center gap-2 border border-[#313131] text-[#313131] px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-[#313131] hover:text-white transition-colors"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      Filters
                    </button>
                  )}
                  <span className="text-[#535353] text-sm font-medium">{filteredProducts.length} products found</span>
                </div>

                <div className="flex items-center bg-gray-100 rounded-lg p-1 border border-gray-200">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-md transition-colors ${viewMode === "grid" ? "bg-[#ebeb56] text-[#313131] shadow-sm" : "text-[#535353] hover:text-[#313131]"}`}
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-md transition-colors ${viewMode === "list" ? "bg-[#ebeb56] text-[#313131] shadow-sm" : "text-[#535353] hover:text-[#313131]"}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Infinite Loading Map Checks */}
              {loading ? (
                <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8" : "space-y-4 mb-8"}>
                  {[...Array(6)].map((_, index) => (
                    viewMode === "grid" 
                      ? <ProductCard key={index} product={{}} /> 
                      : <ProductListItem key={index} product={{}} />
                  ))}
                </div>
              ) : currentProducts.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm mb-8">
                  <p className="text-gray-400 font-medium">No matches available. Try adjustments.</p>
                </div>
              ) : (
                <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8" : "space-y-4 mb-8"}>
                  {currentProducts.map((product) => (
                    viewMode === "grid"
                      ? <ProductCard key={product.id || product._id} product={product} />
                      : <ProductListItem key={product.id || product._id} product={product} />
                  ))}
                </div>
              )}

              {/* Pagination Row Setup */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mb-5">
                  <button
                    onClick={() => setSearchParams({ page: String(Math.max(currentPage - 1, 1)) })}
                    disabled={currentPage === 1}
                    className="border border-[#313131] text-[#313131] p-2 rounded-lg disabled:opacity-30 hover:bg-[#313131] hover:text-white transition-colors bg-transparent"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  
                  {[...Array(totalPages)].map((_, index) => (
                    <button
                      key={index}
                      onClick={() => { setSearchParams({ page: String(index + 1) }) }}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition-all ${
                        index + 1 === currentPage
                          ? "bg-[#e8e810] text-[#313131] font-bold shadow-sm"
                          : "border border-[#313131] text-[#313131] hover:bg-[#313131] hover:text-white bg-transparent"
                      }`}
                    >
                      {index + 1}
                    </button>
                  ))}

                  <button
                    onClick={() => setSearchParams({ page: String(Math.min(currentPage + 1, totalPages)) })}
                    disabled={currentPage === totalPages}
                    className="border border-[#313131] text-[#313131] p-2 rounded-lg disabled:opacity-30 hover:bg-[#313131] hover:text-white transition-colors bg-transparent"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  )
}

export default Shop;