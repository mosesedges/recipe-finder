import { useId, useState } from "react";
import { navigateWithForm } from "@/lib/form-navigation";
import { MAX_SEARCH_LENGTH } from "@/lib/search-params";

/**
 * Props for the SearchBar component
 */
interface SearchBarProps {
  /** Default value to pre-populate the search input */
  defaultValue?: string;
  /** Placeholder text for the search input */
  placeholder?: string;
  /** Active category filters, kept when a new search is submitted */
  selectedCategories?: string[];
  /** Active area filters, kept when a new search is submitted */
  selectedAreas?: string[];
}

/**
 * SearchBar Component
 *
 * A search form that submits via GET to the homepage, so it works without
 * JavaScript. With JavaScript it navigates client-side instead.
 *
 * Active filters are carried as hidden inputs so searching does not clear
 * them. The page number is deliberately left out so a new search starts on
 * page 1.
 *
 * @example
 * ```tsx
 * <SearchBar defaultValue="pasta" selectedCategories={["Seafood"]} />
 * ```
 */
export default function SearchBar({
  placeholder = "Search for meals...",
  defaultValue = "",
  selectedCategories = [],
  selectedAreas = [],
}: SearchBarProps) {
  const inputId = useId();
  const [searchValue, setSearchValue] = useState(defaultValue);
  const [syncedDefault, setSyncedDefault] = useState(defaultValue);

  // Client-side navigation (e.g. back/forward) re-renders with a new
  // defaultValue without remounting, so keep the input in step with the URL.
  if (defaultValue !== syncedDefault) {
    setSyncedDefault(defaultValue);
    setSearchValue(defaultValue);
  }

  return (
    <form
      method="GET"
      action="/"
      role="search"
      className="w-full"
      onSubmit={(event) => {
        event.preventDefault();
        navigateWithForm(event.currentTarget);
      }}
    >
      <label htmlFor={inputId} className="sr-only">
        Search meals by name
      </label>
      <div className="flex gap-2">
        <div className="flex-1">
          <SearchInput
            id={inputId}
            name="search"
            value={searchValue}
            onChange={setSearchValue}
            placeholder={placeholder}
          />
        </div>
        <SearchButton>Search</SearchButton>
      </div>

      {selectedCategories.map((category) => (
        <input key={`category-${category}`} type="hidden" name="category" value={category} />
      ))}
      {selectedAreas.map((area) => (
        <input key={`area-${area}`} type="hidden" name="area" value={area} />
      ))}
    </form>
  );
}

// Search sub-components

interface SearchInputProps {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

function SearchInput({ id, name, value, onChange, placeholder }: SearchInputProps) {
  return (
    <input
      id={id}
      type="search"
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={MAX_SEARCH_LENGTH}
      enterKeyHint="search"
      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden"
    />
  );
}

interface SearchButtonProps {
  children: React.ReactNode;
}

function SearchButton({ children }: SearchButtonProps) {
  return (
    <button
      type="submit"
      className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      {children}
    </button>
  );
}
