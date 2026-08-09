import React from 'react';
import { X, Monitor, Globe, Server, Hash, Clock, ShieldAlert } from 'lucide-react';

export const EventDetailsDrawer = ({ event, isOpen, onClose }) => {
  if (!isOpen || !event) return null;

  const formatDate = (dateString) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).format(new Date(dateString));
  };

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 transition-opacity" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-[#102B45] shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-in-out border-l border-[#284A68] overflow-y-auto">
        
        <div className="px-6 py-4 border-b border-[#284A68] flex items-center justify-between bg-[#0A2238] sticky top-0 z-10">
          <div>
            <h3 className="text-lg font-bold text-[#F8FAFC]">Event Details</h3>
            <p className="text-[10px] font-mono text-[#B6C5D6] mt-1">{event.id}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-[#102B45] border border-[#284A68] rounded-lg text-[#7F94AA] hover:text-[#B6C5D6] hover:bg-[#0A2238]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-8 flex-1">
          
          {/* Header Info */}
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                event.severity === 'Critical' ? 'bg-red-100 text-red-700' :
                event.severity === 'Error' ? 'bg-orange-100 text-orange-700' :
                event.severity === 'Warning' ? 'bg-amber-100 text-amber-700' :
                event.severity === 'Success' ? 'bg-green-100 text-green-700' :
                'bg-[#F4B400]/15 text-[#F4B400]'
              }`}>
                {event.severity}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${event.status === 'Success' ? 'text-green-600 border border-green-200 bg-green-50' : 'text-red-600 border border-red-200 bg-red-50'}`}>
                {event.status}
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#F8FAFC]">{event.action}</h2>
            <p className="text-sm text-[#B6C5D6] font-medium">{event.module} Module</p>
          </div>

          {/* Actor & Resource */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-[#0A2238] rounded-xl border border-[#284A68]">
              <p className="text-[10px] uppercase font-bold text-[#7F94AA] mb-1">Actor</p>
              <p className="text-sm font-bold text-[#F8FAFC] truncate" title={event.user}>{event.user}</p>
              <p className="text-xs text-[#B6C5D6]">{event.role}</p>
            </div>
            <div className="p-4 bg-[#0A2238] rounded-xl border border-[#284A68]">
              <p className="text-[10px] uppercase font-bold text-[#7F94AA] mb-1">Target Resource</p>
              <p className="text-sm font-bold text-[#F8FAFC] truncate" title={event.resource}>{event.resource}</p>
            </div>
          </div>

          {/* Context Details */}
          <div>
            <h4 className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider border-b border-[#284A68] pb-2 mb-3 flex items-center">
              <Hash className="h-4 w-4 mr-2 text-[#7F94AA]" /> Event Context
            </h4>
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <pre className="text-[11px] font-mono text-emerald-400">
                {JSON.stringify(event.details, null, 2)}
              </pre>
            </div>
            {event.severity === 'Critical' && (
              <div className="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg flex items-start text-xs text-red-800">
                <ShieldAlert className="h-4 w-4 mr-2 flex-shrink-0 mt-0.5" />
                This event triggered an automated security alert to administrators.
              </div>
            )}
          </div>

          {/* Environment */}
          <div>
            <h4 className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider border-b border-[#284A68] pb-2 mb-3 flex items-center">
              <Globe className="h-4 w-4 mr-2 text-[#7F94AA]" /> Environment
            </h4>
            <ul className="space-y-3">
              <li className="flex items-center text-sm">
                <Server className="h-4 w-4 text-[#7F94AA] mr-3 w-5" />
                <span className="text-[#B6C5D6] w-24">IP Address:</span>
                <span className="font-medium text-[#F8FAFC] font-mono text-xs">{event.ip}</span>
              </li>
              <li className="flex items-center text-sm">
                <Monitor className="h-4 w-4 text-[#7F94AA] mr-3 w-5" />
                <span className="text-[#B6C5D6] w-24">Device/OS:</span>
                <span className="font-medium text-[#F8FAFC]">{event.device} • {event.os}</span>
              </li>
              <li className="flex items-center text-sm">
                <Globe className="h-4 w-4 text-[#7F94AA] mr-3 w-5" />
                <span className="text-[#B6C5D6] w-24">Browser:</span>
                <span className="font-medium text-[#F8FAFC]">{event.browser}</span>
              </li>
              <li className="flex items-center text-sm">
                <Clock className="h-4 w-4 text-[#7F94AA] mr-3 w-5" />
                <span className="text-[#B6C5D6] w-24">Timestamp:</span>
                <span className="font-medium text-[#F8FAFC]">{formatDate(event.timestamp)}</span>
              </li>
            </ul>
          </div>

        </div>
        
        <div className="p-4 bg-[#0A2238] border-t border-[#284A68]">
          <button onClick={onClose} className="w-full py-2 bg-[#102B45] border border-[#284A68] rounded-lg text-sm font-bold text-[#F8FAFC] hover:bg-[#163554] shadow-sm">
            Close Panel
          </button>
        </div>

      </div>
    </>
  );
};
