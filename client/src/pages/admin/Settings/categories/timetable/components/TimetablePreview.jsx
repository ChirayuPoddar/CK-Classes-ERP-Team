import React from 'react';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';

export const TimetablePreview = ({ settings }) => {
  if (!settings) return null;

  const { general, period, appearance } = settings;

  // Compute mock blocks based on settings
  const periods = general.maxPeriodsPerDay || 8;
  const breakDuration = period.breakDuration || 15;
  const lunchDuration = period.lunchDuration || 45;
  
  const isCompact = appearance?.compactMode;
  const hasWeekendHighlight = appearance?.weekendHighlighting;
  const isColorCoded = appearance?.colorCoding !== 'None';

  return (
    <div className="bg-[#102B45] rounded-2xl shadow-xl border border-[#284A68] overflow-hidden">
      <div className="px-6 py-4 border-b border-[#284A68] bg-[#0A2238] flex items-center justify-between">
        <div className="flex items-center">
          <CalendarIcon className="h-5 w-5 text-indigo-600 mr-2" />
          <h3 className="text-sm font-bold text-[#F8FAFC]">Live Preview</h3>
        </div>
        <span className="text-xs font-medium px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full">
          {general.defaultView} View
        </span>
      </div>

      <div className="p-6 bg-[#0A2238]">
        <div className="bg-[#102B45] rounded-xl shadow-sm border border-[#284A68] p-4">
          {/* Header Row */}
          <div className="grid grid-cols-6 gap-2 mb-2">
            <div className="text-xs font-bold text-[#7F94AA] uppercase text-center py-2">Time</div>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(day => (
              <div key={day} className="text-xs font-bold text-[#F8FAFC] uppercase text-center py-2 bg-[#0A2238] rounded-md">
                {day}
              </div>
            ))}
          </div>

          {/* Time Blocks */}
          <div className="space-y-2">
            {Array.from({ length: Math.min(periods, 6) }).map((_, i) => (
              <React.Fragment key={i}>
                <div className="grid grid-cols-6 gap-2">
                  <div className="text-[10px] font-medium text-[#B6C5D6] flex items-center justify-center border-r border-[#284A68]">
                    {8 + i}:00
                  </div>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(day => (
                    <div 
                      key={`${day}-${i}`}
                      className={`
                        rounded-lg border flex items-center justify-center flex-col text-center
                        ${isCompact ? 'py-2' : 'py-3'}
                        ${isColorCoded ? 'bg-indigo-50 border-indigo-100' : 'bg-[#102B45] border-[#284A68]'}
                      `}
                    >
                      <span className={`text-[10px] font-bold ${isColorCoded ? 'text-indigo-700' : 'text-[#F8FAFC]'}`}>
                        MATH
                      </span>
                      {!isCompact && (
                        <span className="text-[9px] text-[#7F94AA] mt-1">Mr. Smith</span>
                      )}
                    </div>
                  ))}
                </div>
                
                {/* Simulated Breaks */}
                {i === 2 && (
                  <div className="grid grid-cols-6 gap-2 my-1">
                    <div className="col-start-2 col-span-5 bg-orange-50 border border-orange-100 rounded text-[10px] text-orange-600 font-medium py-1 text-center flex items-center justify-center">
                      <Clock className="h-3 w-3 mr-1" />
                      Short Break ({breakDuration}m)
                    </div>
                  </div>
                )}
                {i === 4 && (
                  <div className="grid grid-cols-6 gap-2 my-1">
                    <div className="col-start-2 col-span-5 bg-emerald-50 border border-emerald-100 rounded text-[10px] text-emerald-600 font-medium py-1 text-center flex items-center justify-center">
                      <Clock className="h-3 w-3 mr-1" />
                      Lunch Break ({lunchDuration}m)
                    </div>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-[#B6C5D6]">
          <p>Mock data based on current settings.</p>
          <p>Total Periods: {periods}</p>
        </div>
      </div>
    </div>
  );
};
