
import React, { useState } from 'react';
import { BusinessLead } from '../types';

interface ResultsTableProps {
  leads: BusinessLead[];
  sources: any[];
}

const CopyableText: React.FC<{ text: string | null; children: React.ReactNode; className?: string }> = ({ text, children, className = "" }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    if (!text) return;
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  if (!text) return <>{children}</>;

  return (
    <div 
      onClick={handleCopy}
      className={`relative group cursor-pointer hover:bg-slate-100 rounded px-1 -mx-1 transition-colors ${className}`}
      title="Click to copy"
    >
      {children}
      {copied && (
        <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-1 px-2 rounded shadow-lg animate-bounce z-20 whitespace-nowrap">
          Copied!
        </span>
      )}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-40 transition-opacity pr-2 hidden sm:block">
        <i className="far fa-copy text-xs"></i>
      </div>
    </div>
  );
};

const ResultsTable: React.FC<ResultsTableProps> = ({ leads, sources }) => {
  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
          <i className="fas fa-folder-open text-slate-300 text-4xl"></i>
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">No leads found</h3>
        <p className="text-slate-500 max-w-xs mx-auto">
          Try adjusting your keywords or location settings. Only businesses with a 3.5+ rating are shown.
        </p>
      </div>
    );
  }

  const exportCSV = () => {
    const headers = ['Name', 'Email', 'Phone', 'Website', 'Address', 'Rating'];
    const rows = leads.map(l => [
      `"${l.name}"`,
      `"${l.email || 'N/A'}"`,
      `"${l.phone || 'N/A'}"`,
      `"${l.website || 'N/A'}"`,
      `"${l.address}"`,
      `"${l.rating || 'N/A'}"`
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `bizscout-leads-${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          Found {leads.length} Active Leads
          <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full uppercase flex items-center gap-1">
            <i className="fas fa-star text-[8px]"></i> 3.5+ Rating
          </span>
        </h2>
        <button 
          onClick={exportCSV}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-all"
        >
          <i className="fas fa-download"></i>
          Export to CSV
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Business Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Contact Details</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Website</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Physical Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 align-top">
                    <CopyableText text={lead.name}>
                      <div className="font-bold text-slate-900 py-1">{lead.name}</div>
                      {lead.rating && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <i className="fas fa-star text-amber-400 text-[10px]"></i>
                          <span className="text-[10px] font-bold text-slate-500">{lead.rating}</span>
                        </div>
                      )}
                    </CopyableText>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <div className="space-y-2">
                      <CopyableText text={lead.email}>
                        {lead.email ? (
                          <div className="flex items-center gap-2 text-sm text-slate-600 py-1">
                            <i className="far fa-envelope text-indigo-400 w-4"></i>
                            <span className="font-medium">{lead.email}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-xs text-slate-400 italic py-1">
                            <i className="far fa-envelope w-4"></i> No email
                          </div>
                        )}
                      </CopyableText>
                      <CopyableText text={lead.phone}>
                        {lead.phone ? (
                          <div className="flex items-center gap-2 text-sm text-slate-600 py-1">
                            <i className="fas fa-phone-alt text-indigo-400 w-4"></i>
                            <span className="font-medium">{lead.phone}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-xs text-slate-400 italic py-1">
                            <i className="fas fa-phone-alt w-4"></i> No phone
                          </div>
                        )}
                      </CopyableText>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    {lead.website ? (
                      <a 
                        href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-indigo-600 font-medium hover:underline bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100 transition-all hover:bg-indigo-100"
                      >
                        Visit Site
                        <i className="fas fa-external-link-alt text-[10px]"></i>
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">N/A</span>
                    )}
                  </td>
                  <td className="px-6 py-4 align-top">
                    <CopyableText text={lead.address}>
                      <div className="flex items-start gap-2 max-w-xs py-1">
                        <i className="fas fa-map-marker-alt text-slate-300 mt-1"></i>
                        <span className="text-sm text-slate-600 leading-relaxed">{lead.address}</span>
                      </div>
                    </CopyableText>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest px-1">
        <i className="fas fa-info-circle"></i>
        <span>Closed businesses and those with ratings below 3.5 are automatically hidden.</span>
      </div>

      {sources.length > 0 && (
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <i className="fas fa-shield-halved text-indigo-400"></i>
            Verification Sources
          </p>
          <div className="flex flex-wrap gap-2">
            {sources.map((source, i) => (
              source.web && (
                <a 
                  key={i} 
                  href={source.web.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-[10px] bg-slate-50 border border-slate-100 text-slate-600 px-3 py-1.5 rounded-full hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-100 transition-all inline-flex items-center gap-1.5"
                >
                  <i className="fas fa-globe text-[8px]"></i>
                  {source.web.title || "Directory Link"}
                </a>
              )
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsTable;
