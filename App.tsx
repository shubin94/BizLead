
import React, { useState, useEffect } from 'react';
import { SearchFilters, BusinessLead, AppStatus } from './types';
import { searchBusinesses } from './services/geminiService';
import SearchSidebar from './components/SearchSidebar';
import ResultsTable from './components/ResultsTable';

const LOADING_STEPS = [
  "Scanning Google Business Profiles...",
  "Cross-referencing Location Data...",
  "Verifying Addresses...",
  "Checking Operational Status...",
  "Filtering for Good Ratings (3.5+)..."
];

interface FiltrationStats {
  totalRaw: number;
  failedCity: number;
  failedRating: number;
  failedStatus: number;
  failedWebsite: number;
  failedPhone: number;
  failedEmail: number;
}

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [leads, setLeads] = useState<BusinessLead[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<FiltrationStats | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [activeFilters, setActiveFilters] = useState<SearchFilters | null>(null);

  useEffect(() => {
    let interval: any;
    if (status === AppStatus.SEARCHING) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [status]);

  const handleSearch = async (filters: SearchFilters) => {
    setStatus(AppStatus.SEARCHING);
    setActiveFilters(filters);
    setErrorMessage(null);
    setLeads([]);
    setStats(null);
    
    try {
      const { leads: rawLeads, sources: resultSources } = await searchBusinesses(filters);
      
      const cityLower = (filters.city || "").toLowerCase();
      // Expanded variations for Bengaluru
      const variations = [cityLower];
      if (cityLower.includes('bengaluru') || cityLower.includes('bangalore')) {
        variations.push('bengaluru', 'bangalore', 'bengaluru urban', 'bengaluru rural');
      }

      const currentStats: FiltrationStats = {
        totalRaw: rawLeads.length,
        failedCity: 0,
        failedRating: 0,
        failedStatus: 0,
        failedWebsite: 0,
        failedPhone: 0,
        failedEmail: 0
      };

      const strictlyFilteredLeads = rawLeads.filter(lead => {
        const address = (lead.address || "").toLowerCase();
        
        // 1. City Match
        const locationOk = variations.some(v => address.includes(v));
        if (!locationOk) {
          currentStats.failedCity++;
          return false;
        }

        // 2. Rating Check
        const ratingOk = (lead.rating || 0) >= 3.5;
        if (!ratingOk) {
          currentStats.failedRating++;
          return false;
        }

        // 3. Status Check
        const openOk = !lead.isClosed;
        if (!openOk) {
          currentStats.failedStatus++;
          return false;
        }
        
        // 4. Content Filters
        if (filters.hasWebsite && !(lead.website && lead.website.trim().length > 0)) {
          currentStats.failedWebsite++;
          return false;
        }
        if (filters.hasPhone && !(lead.phone && lead.phone.trim().length > 0)) {
          currentStats.failedPhone++;
          return false;
        }
        if (filters.hasEmail && !(lead.email && lead.email.trim().length > 0)) {
          currentStats.failedEmail++;
          return false;
        }
        
        return true;
      });

      setStats(currentStats);
      setLeads(strictlyFilteredLeads);
      setSources(resultSources);
      setStatus(AppStatus.SUCCESS);
    } catch (error: any) {
      console.error(error);
      let msg = "The search engine encountered an issue. Please check your network or API key.";
      if (error.message?.includes("API key not valid")) msg = "Invalid API Key.";
      
      setErrorMessage(msg);
      setStatus(AppStatus.ERROR);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-50">
      <SearchSidebar onSearch={handleSearch} isLoading={status === AppStatus.SEARCHING} />

      <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {status === AppStatus.IDLE && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fadeIn">
              <div className="w-64 h-64 mb-10 bg-white rounded-3xl border border-slate-200 flex items-center justify-center shadow-xl rotate-3 relative overflow-hidden group">
                <div className="absolute inset-0 bg-slate-50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <i className="fas fa-map-marked-alt text-8xl text-slate-900 relative z-10"></i>
              </div>
              <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">BizScout AI</h2>
              <p className="text-lg text-slate-500 max-w-lg mb-8">
                Targeted lead generation with built-in quality control. Results are strictly filtered for active status and 3.5+ ratings.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:border-indigo-200 transition-colors">
                  <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex-shrink-0 flex items-center justify-center">
                    <i className="fas fa-star text-xl"></i>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-slate-800">Rating Filter</p>
                    <p className="text-xs text-slate-500">Only 3.5+ star businesses</p>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:border-indigo-200 transition-colors">
                  <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex-shrink-0 flex items-center justify-center">
                    <i className="fas fa-check-circle text-xl"></i>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-slate-800">Operational Check</p>
                    <p className="text-xs text-slate-500">Excludes closed businesses</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {status === AppStatus.SEARCHING && (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <div className="relative w-32 h-32 mb-10">
                <div className="absolute inset-0 border-8 border-slate-100 rounded-full"></div>
                <div className="absolute inset-0 border-8 border-t-indigo-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <i className="fas fa-building-circle-check text-2xl text-indigo-600 animate-pulse"></i>
                </div>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Analyzing Marketplace...</h2>
              <p className="text-indigo-700 font-bold text-sm mb-6 uppercase tracking-wider">
                {LOADING_STEPS[loadingStep]}
              </p>
            </div>
          )}

          {status === AppStatus.ERROR && (
            <div className="bg-red-50 border border-red-200 p-8 rounded-2xl flex flex-col items-center text-center animate-shake">
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                <i className="fas fa-exclamation-triangle text-2xl"></i>
              </div>
              <h3 className="text-xl font-bold text-red-900 mb-2">Search Interrupted</h3>
              <p className="text-red-700 mb-6 text-sm max-w-md">{errorMessage}</p>
              <button 
                onClick={() => setStatus(AppStatus.IDLE)}
                className="bg-white border border-red-200 text-red-700 hover:bg-red-100 px-6 py-2 rounded-xl font-bold shadow-sm transition-all"
              >
                Try Again
              </button>
            </div>
          )}

          {status === AppStatus.SUCCESS && (
            <div className="animate-fadeIn">
              {leads.length > 0 ? (
                <>
                  <div className="mb-4 bg-indigo-50 border border-indigo-100 text-indigo-700 px-4 py-3 rounded-xl text-xs flex items-center gap-3 shadow-sm">
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center flex-shrink-0 border border-indigo-200">
                      <i className="fas fa-filter text-indigo-400"></i>
                    </div>
                    <span>
                      Active Results for <strong>{activeFilters?.city}</strong>. 
                      {stats && stats.totalRaw > leads.length && (
                        <span> Filtered out {stats.totalRaw - leads.length} entries for failing quality/location checks.</span>
                      )}
                    </span>
                  </div>
                  <ResultsTable leads={leads} sources={sources} />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10">
                  <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl">
                    <div className="bg-slate-50 border-b border-slate-200 p-8 text-center">
                      <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-200">
                        <i className="fas fa-search-minus text-slate-300 text-3xl"></i>
                      </div>
                      <h3 className="text-2xl font-black text-slate-900 mb-2">Zero Leads Found</h3>
                      <p className="text-slate-500 text-sm">
                        The AI found {stats?.totalRaw || 0} potential businesses, but <strong>none</strong> met your strict criteria.
                      </p>
                    </div>
                    
                    <div className="p-8 space-y-4">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <i className="fas fa-stethoscope"></i>
                        Filtration Diagnostic
                      </h4>
                      
                      <div className="grid grid-cols-1 gap-2">
                        <div className={`flex items-center justify-between p-3 rounded-xl border ${stats?.failedCity ? 'bg-red-50 border-red-100 text-red-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                          <div className="flex items-center gap-3">
                            <i className="fas fa-map-marker-alt w-5 text-center"></i>
                            <span className="text-sm font-medium">Wrong Location / Suburb</span>
                          </div>
                          <span className="font-bold">{stats?.failedCity || 0}</span>
                        </div>
                        
                        <div className={`flex items-center justify-between p-3 rounded-xl border ${stats?.failedRating ? 'bg-red-50 border-red-100 text-red-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                          <div className="flex items-center gap-3">
                            <i className="fas fa-star w-5 text-center"></i>
                            <span className="text-sm font-medium">Rating below 3.5 Stars</span>
                          </div>
                          <span className="font-bold">{stats?.failedRating || 0}</span>
                        </div>

                        <div className={`flex items-center justify-between p-3 rounded-xl border ${stats?.failedStatus ? 'bg-red-50 border-red-100 text-red-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                          <div className="flex items-center gap-3">
                            <i className="fas fa-door-closed w-5 text-center"></i>
                            <span className="text-sm font-medium">Permanently/Temporarily Closed</span>
                          </div>
                          <span className="font-bold">{stats?.failedStatus || 0}</span>
                        </div>

                        {(activeFilters?.hasWebsite || activeFilters?.hasPhone || activeFilters?.hasEmail) && (
                          <div className={`flex items-center justify-between p-3 rounded-xl border ${(stats?.failedWebsite || 0) + (stats?.failedPhone || 0) + (stats?.failedEmail || 0) > 0 ? 'bg-red-50 border-red-100 text-red-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                            <div className="flex items-center gap-3">
                              <i className="fas fa-id-card w-5 text-center"></i>
                              <span className="text-sm font-medium">Missing Required Contact Info</span>
                            </div>
                            <span className="font-bold">{(stats?.failedWebsite || 0) + (stats?.failedPhone || 0) + (stats?.failedEmail || 0)}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-6 pt-6 border-t border-slate-100">
                        <p className="text-xs text-slate-400 leading-relaxed mb-6">
                          <strong>Pro Tip:</strong> If many failed the <strong>Location</strong> check, try using a broader keyword or a custom city name in the sidebar. For <strong>{activeFilters?.city}</strong>, ensure the AI is finding businesses physically inside city limits.
                        </p>
                        <button 
                          onClick={() => setStatus(AppStatus.IDLE)}
                          className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
                        >
                          Modify Search Parameters
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
