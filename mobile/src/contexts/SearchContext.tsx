import React, { createContext, useContext, useState, useCallback } from "react";

interface SearchContextType {
  specialtyFilter: string | null;
  setSpecialtyFilter: (specialty: string | null) => void;
  clearSpecialtyFilter: () => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export const SearchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [specialtyFilter, setSpecialtyFilterState] = useState<string | null>(null);

  const setSpecialtyFilter = useCallback((specialty: string | null) => {
    setSpecialtyFilterState(specialty);
  }, []);

  const clearSpecialtyFilter = useCallback(() => {
    setSpecialtyFilterState(null);
  }, []);

  return (
    <SearchContext.Provider value={{ specialtyFilter, setSpecialtyFilter, clearSpecialtyFilter }}>
      {children}
    </SearchContext.Provider>
  );
};

export const useSearch = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error("useSearch must be used within SearchProvider");
  }
  return context;
};