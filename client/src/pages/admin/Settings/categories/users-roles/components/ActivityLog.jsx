import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, ShieldAlert, LogIn, Monitor, Smartphone, Globe, RefreshCcw } from 'lucide-react';
import { iamService } from '@/services/iamService';

export const ActivityLog = ({ searchQuery }) => {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['iam_logs'],
    queryFn: iamService.getLogs
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-12 bg-[#163554] rounded-lg w-full" />
        {[1,2,3,4,5].map(i => <div key={i} className="h-16 bg-[#163554] rounded-lg w-full" />)}
      </div>
    );
  }

  const getActionIcon = (action) => {
    if (action.includes('Login')) return <LogIn className="h-4 w-4 text-emerald-600" />;
    if (action.includes('Failed')) return <ShieldAlert className="h-4 w-4 text-red-600" />;
    if (action.includes('Permissions') || action.includes('Role')) return <ShieldAlert className="h-4 w-4 text-indigo-600" />;
    return <Activity className="h-4 w-4 text-[#B6C5D6]" />;
  };

  const getDeviceIcon = (os) => {
    if (os.includes('iOS') || os.includes('Android')) return <Smartphone className="h-4 w-4 text-[#7F94AA]" />;
    if (os.includes('Mac') || os.includes('Windows')) return <Monitor className="h-4 w-4 text-[#7F94AA]" />;
    return <Globe className="h-4 w-4 text-[#7F94AA]" />;
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#102B45] border border-[#284A68] rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[#B6C5D6] uppercase tracking-wider mb-1">Active Sessions</p>
            <h4 className="text-3xl font-bold text-[#F8FAFC]">142</h4>
          </div>
          <div className="p-3 bg-indigo-50 rounded-lg">
            <Monitor className="h-6 w-6 text-indigo-600" />
          </div>
        </div>
        
        <div className="bg-[#102B45] border border-[#284A68] rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[#B6C5D6] uppercase tracking-wider mb-1">Failed Logins (24h)</p>
            <h4 className="text-3xl font-bold text-red-600">12</h4>
          </div>
          <div className="p-3 bg-red-50 rounded-lg">
            <ShieldAlert className="h-6 w-6 text-red-600" />
          </div>
        </div>

        <div className="bg-[#102B45] border border-[#284A68] rounded-xl p-5 shadow-sm flex flex-col justify-center gap-3">
          <button className="w-full flex items-center justify-center px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors">
            Force Logout All Users
          </button>
          <button className="w-full flex items-center justify-center px-4 py-2 border border-[#284A68] text-[#F8FAFC] rounded-lg text-sm font-medium hover:bg-[#0A2238] transition-colors">
            Export Audit Log
          </button>
        </div>
      </div>

      <div className="bg-[#102B45] border border-[#284A68] rounded-xl shadow-sm overflow-hidden flex-1">
        <div className="px-6 py-4 border-b border-[#284A68] bg-[#0A2238] flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#F8FAFC]">Security & Audit Log</h3>
          <button className="p-2 text-[#7F94AA] hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
            <RefreshCcw className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-[#102B45]">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-[#B6C5D6] uppercase tracking-wider">Time</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-[#B6C5D6] uppercase tracking-wider">User</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-[#B6C5D6] uppercase tracking-wider">Action</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-[#B6C5D6] uppercase tracking-wider">Device & IP</th>
              </tr>
            </thead>
            <tbody className="bg-[#102B45] divide-y divide-[#284A68]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#0A2238] transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#B6C5D6]">
                    {new Date(log.time).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-[#F8FAFC]">
                    {log.user}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className={`p-1.5 rounded-md mr-3 ${log.action.includes('Failed') ? 'bg-red-50' : 'bg-[#0A2238]'}`}>
                        {getActionIcon(log.action)}
                      </div>
                      <span className={`text-sm ${log.action.includes('Failed') ? 'text-red-600 font-semibold' : 'text-[#F8FAFC]'}`}>
                        {log.action}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-[#B6C5D6]">
                      {getDeviceIcon(log.os)}
                      <span className="ml-2">{log.os} &bull; {log.browser}</span>
                      <span className="ml-3 px-2 py-0.5 bg-[#163554] rounded text-xs font-mono">{log.ip}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
