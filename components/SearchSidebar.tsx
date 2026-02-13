
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { SearchFilters } from '../types';
import { COUNTRIES, COMMON_LOCATIONS } from '../constants';

interface SearchSidebarProps {
  onSearch: (filters: SearchFilters) => void;
  isLoading: boolean;
}

const SearchableSelect: React.FC<{
  label: string;
  value: string;
  options: string[];
  placeholder: string;
  onChange: (val: string) => void;
  allowFreeText?: boolean;
}> = ({ label, value, options, placeholder, onChange, allowFreeText = true }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return options;
    return options.filter(opt => opt.toLowerCase().includes(term));
  }, [options, searchTerm]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (allowFreeText) {
      onChange(val);
    }
    setIsOpen(true);
  };

  const handleSelect = (opt: string) => {
    onChange(opt);
    setSearchTerm(opt);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <label className="block text-sm font-semibold text-slate-700 mb-2">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all pr-10 shadow-sm"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
          <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'} text-xs`}></i>
        </div>
      </div>
      
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-72 overflow-y-auto">
          {filteredOptions.length > 0 ? (
            <>
              <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Suggestions</div>
              {filteredOptions.map((opt, i) => (
                <div
                  key={i}
                  onClick={() => handleSelect(opt)}
                  className={`px-4 py-2.5 hover:bg-indigo-50 cursor-pointer text-sm transition-colors ${value.toLowerCase() === opt.toLowerCase() ? 'bg-indigo-50 font-bold text-indigo-600' : 'text-slate-700'}`}
                >
                  {opt}
                </div>
              ))}
            </>
          ) : (
            allowFreeText && searchTerm.length > 0 && (
              <div 
                className="px-4 py-3 text-sm text-indigo-600 font-medium cursor-pointer hover:bg-indigo-50 flex items-center gap-2"
                onClick={() => setIsOpen(false)}
              >
                <i className="fas fa-plus-circle text-xs"></i>
                Use custom: "{searchTerm}"
              </div>
            )
          )}
          {filteredOptions.length === 0 && searchTerm.length === 0 && (
            <div className="px-4 py-3 text-xs text-slate-400 italic">Start typing...</div>
          )}
        </div>
      )}
    </div>
  );
};

const SearchSidebar: React.FC<SearchSidebarProps> = ({ onSearch, isLoading }) => {
  const [filters, setFilters] = useState<SearchFilters>({
    keyword: 'Private Investigator, Detective',
    country: 'India',
    state: 'Goa',
    city: 'Panaji',
    hasWebsite: false,
    hasPhone: false,
    hasEmail: false
  });

  const getCountryKey = (name: string) => {
    return Object.keys(COMMON_LOCATIONS).find(k => k.toLowerCase() === name.toLowerCase());
  };

  const getStateKey = (countryName: string, stateName: string) => {
    const cKey = getCountryKey(countryName);
    if (!cKey) return null;
    return Object.keys(COMMON_LOCATIONS[cKey]).find(k => k.toLowerCase() === stateName.toLowerCase());
  };

  const availableStates = useMemo(() => {
    const cKey = getCountryKey(filters.country);
    return cKey ? Object.keys(COMMON_LOCATIONS[cKey]) : [];
  }, [filters.country]);

  const availableCities = useMemo(() => {
    const sKey = getStateKey(filters.country, filters.state);
    const cKey = getCountryKey(filters.country);
    return (cKey && sKey) ? COMMON_LOCATIONS[cKey][sKey] : [];
  }, [filters.country, filters.state]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!filters.keyword) {
      alert("Please enter a business keyword.");
      return;
    }
    if (!filters.country || !filters.city) {
      alert("Please select a Country and City.");
      return;
    }
    onSearch(filters);
  };

  return (
    <aside className="w-full lg:w-80 bg-white border-r border-slate-200 p-6 flex-shrink-0 flex flex-col h-full overflow-y-auto">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-100">
          <i className="fas fa-search-dollar text-xl"></i>
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 leading-tight">BizScout AI</h1>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Lead Generator</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 flex-1">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Business Keyword</label>
            <div className="relative">
              <input
                type="text"
                value={filters.keyword}
                onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
                placeholder="e.g. Private Investigator, Detective"
                className="w-full px-4 py-2.5 bg-white border border-slate-300 text-slate-900 placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all shadow-sm"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <i className="fas fa-keyboard text-xs"></i>
              </div>
            </div>
          </div>

          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 border-t border-slate-100 pt-4">Location Target</label>
          
          <SearchableSelect
            label="Country"
            value={filters.country}
            options={COUNTRIES}
            placeholder="Search Country..."
            onChange={(val) => setFilters({ ...filters, country: val, state: '', city: '' })}
          />

          <SearchableSelect
            label="State / Region"
            value={filters.state}
            options={availableStates}
            placeholder="Search State..."
            onChange={(val) => setFilters({ ...filters, state: val, city: '' })}
          />

          <SearchableSelect
            label="City"
            value={filters.city}
            options={availableCities}
            placeholder="Search City..."
            onChange={(val) => setFilters({ ...filters, city: val })}
          />
        </div>

        <div className="pt-4 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Data Quality</label>
          <div className="space-y-3">
            {[
              { id: 'hasWebsite', label: 'Website Available' },
              { id: 'hasPhone', label: 'Phone Number Available' },
              { id: 'hasEmail', label: 'Email Address Listed' }
            ].map(f => (
              <label key={f.id} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 transition-all bg-white"
                  checked={(filters as any)[f.id]}
                  onChange={(e) => setFilters({ ...filters, [f.id]: e.target.checked })}
                />
                <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors font-medium">
                  {f.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-slate-900 hover:bg-black disabled:bg-slate-400 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 mt-4"
        >
          {isLoading ? (
            <i className="fas fa-circle-notch fa-spin"></i>
          ) : (
            <i className="fas fa-bolt text-indigo-400"></i>
          )}
          {isLoading ? 'Searching...' : 'Find Leads'}
        </button>
      </form>
    </aside>
  );
};

export default SearchSidebar;
