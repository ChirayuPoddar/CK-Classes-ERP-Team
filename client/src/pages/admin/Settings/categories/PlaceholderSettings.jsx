import React from 'react';

export const PlaceholderSettings = ({ category }) => {
  const Icon = category.icon;

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="bg-[#102B45] rounded-xl shadow-premium-1 border border-[#284A68] overflow-hidden">
        <div className="px-6 py-8 sm:p-10 text-center">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-[#0A2238] border border-[#284A68] shadow-sm mb-6">
            <Icon className="h-8 w-8 text-[#7F94AA]" />
          </div>
          <h3 className="text-xl font-bold text-[#F8FAFC] mb-2">{category.title} Settings</h3>
          <p className="text-[#B6C5D6] mb-8 max-w-lg mx-auto">
            {category.description}. The architecture is ready for future implementation.
          </p>
          
          <div className="p-8 border-2 border-dashed border-[#284A68] rounded-xl bg-[#0A2238]/50">
            <p className="text-sm text-[#7F94AA] font-medium uppercase tracking-wider">Configuration Area Placeholder</p>
          </div>
        </div>
      </div>
    </div>
  );
};
