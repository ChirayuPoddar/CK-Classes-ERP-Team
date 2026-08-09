import React from 'react';
import { cn } from '@/utils/cn';
import { motion } from 'framer-motion';

export const SettingsSidebar = ({ 
  categories, 
  activeCategoryId, 
  onSelectCategory,
  searchQuery
}) => {
  // Filter categories based on search query (if any)
  const filteredCategories = categories.filter(category => {
    if (!searchQuery) return true;
    const lowerQuery = searchQuery.toLowerCase();
    return category.title.toLowerCase().includes(lowerQuery) || 
           category.description.toLowerCase().includes(lowerQuery);
  });

  return (
    <div className="w-full md:w-64 shrink-0 h-full overflow-y-auto border-r border-[#284A68] bg-[#0A2238]/50 p-4">
      <h3 className="text-xs font-bold tracking-wider text-[#7F94AA] uppercase mb-4 px-3">
        Settings Menu
      </h3>
      
      {filteredCategories.length === 0 ? (
        <div className="text-sm text-[#B6C5D6] px-3 py-4 text-center">
          No categories match your search.
        </div>
      ) : (
        <nav className="space-y-1">
          {filteredCategories.map((category) => {
            const isActive = category.id === activeCategoryId;
            const Icon = category.icon;
            
            return (
              <button
                key={category.id}
                onClick={() => onSelectCategory(category.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 group text-left relative overflow-hidden select-none cursor-pointer",
                  isActive 
                    ? "bg-[#F4B400] text-[#061826] font-black shadow-sm" 
                    : "text-[#B6C5D6] hover:bg-[#163554] hover:text-[#F8FAFC]"
                )}
              >
                <div className={cn(
                  "p-1.5 rounded-lg transition-colors flex items-center justify-center shrink-0",
                  isActive ? "bg-black/10 text-[#061826]" : "bg-transparent text-[#F4B400] group-hover:text-[#FFD54F]"
                )}>
                  <Icon className="h-4 w-4 stroke-[2]" />
                </div>
                <span className="truncate flex-1 z-10">{category.title}</span>
                
                {isActive && (
                  <span className="w-1 h-4 bg-[#061826] rounded-full z-10" />
                )}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
};
