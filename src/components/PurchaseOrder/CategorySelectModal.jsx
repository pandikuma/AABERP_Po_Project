import React from 'react';

const CategorySelectModal = ({ isOpen, onClose, onSelect, selectedCategory, categories = [] }) => {

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end">
      <div className="bg-white w-full rounded-tl-[16px] rounded-tr-[16px] p-6 pb-8" style={{ minHeight: '260px' }}>
        <div className="flex justify-between items-center mb-4">
          <p className="text-[16px] font-medium text-black">Select Category</p>
          <button onClick={onClose} className="text-[#e4572e] text-[14px] font-semibold underline">
            Cancel
          </button>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          {categories.map((category) => (
            <button
              key={category.label || category}
              onClick={() => onSelect(category.label || category)}
              className={`h-[36px] rounded-[6px] px-3 flex items-center justify-between ${
                selectedCategory === (category.label || category)
                  ? 'bg-white border-[0.8px] border-[#26bf94]'
                  : 'bg-[#f3f5f7]'
              }`}
            >
              <p className="text-[12px] font-medium text-black">{category.label || category}</p>
              {selectedCategory === (category.label || category) && (
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="7" cy="7" r="6" stroke="#26bf94" strokeWidth="2" />
                  <path d="M4 7L6 9L10 5" stroke="#26bf94" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategorySelectModal;


