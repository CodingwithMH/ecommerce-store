import { createContext, useState } from "react";

const FiltersContext = createContext(null);

export const initialFilters = {
  categories: [],
  priceRange: "",
  rating: "",
  search: "",
  page: 1,
  limit: 20,
};

export const FiltersProvider = ({ children }) => {
  const [draftFilters, setDraftFilters] = useState({ ...initialFilters });
  const [appliedFilters, setAppliedFilters] = useState({ ...initialFilters });

  return (
    <FiltersContext.Provider 
      value={{ 
        draftFilters, 
        setDraftFilters, 
        appliedFilters, 
        setAppliedFilters,
        initialFilters 
      }}
    >
      {children}
    </FiltersContext.Provider>
  );
};

export default FiltersContext;