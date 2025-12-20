import React, { useState, useEffect } from 'react';
import CategorySelectModal from './CategorySelectModal';
import SearchableDropdown from './SearchableDropdown';
import SelectOptionModal from './SelectOptionModal';
import AddOptionModal from './AddOptionModal';

const InputData = () => {
    const [category, setCategory] = useState('');
    const [selectedGroupName, setSelectedGroupName] = useState('');
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    
    // Modal states for all dropdowns
    const [showItemNameModal, setShowItemNameModal] = useState(false);
    const [showAddItemNameModal, setShowAddItemNameModal] = useState(false);
    const [showModelModal, setShowModelModal] = useState(false);
    const [showAddModelModal, setShowAddModelModal] = useState(false);
    const [showTypeModal, setShowTypeModal] = useState(false);
    const [showAddTypeModal, setShowAddTypeModal] = useState(false);
    const [showBrandModal, setShowBrandModal] = useState(false);
    const [showAddBrandModal, setShowAddBrandModal] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        itemName: '',
        model: '',
        type: '',
        brand: '',
        minQty: '',
        defaultQty: ''
    });

    // Item list state
    const [itemList, setItemList] = useState([]);

    // Options for dropdowns
    const [itemNameOptions, setItemNameOptions] = useState([]);
    const [modelOptions, setModelOptions] = useState([]);
    const [brandOptions, setBrandOptions] = useState([]);
    const [typeOptions, setTypeOptions] = useState([]);
    
    // Category options from API
    const [categoryOptions, setCategoryOptions] = useState([]);

    // Clean up empty strings from localStorage
    const cleanupLocalStorage = () => {
        const optionKeys = ['itemNameOptions', 'brandOptions', 'modelOptions', 'typeOptions'];
        optionKeys.forEach(key => {
            const saved = localStorage.getItem(key);
            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    const cleaned = parsed.filter(item => 
                        item && typeof item === 'string' && item.trim() !== ''
                    );
                    if (cleaned.length !== parsed.length) {
                        localStorage.setItem(key, JSON.stringify(cleaned));
                    }
                } catch (error) {
                    console.error(`Error cleaning ${key}:`, error);
                }
            }
        });
    };

    // Load options from localStorage and API
    useEffect(() => {
        cleanupLocalStorage(); // Clean up empty strings first
        loadOptions();
        loadItemList();
        fetchPoCategory();
    }, []);
    
    // Fetch categories with IDs from API
    const fetchPoCategory = async () => {
        try {
            const response = await fetch('https://backendaab.in/aabuildersDash/api/po_category/getAll');
            if (response.ok) {
                const data = await response.json();
                const options = (data || []).map(item => ({
                    value: item.category || '',
                    label: item.category || '',
                    id: item.id || null,
                }));
                setCategoryOptions(options);
            } else {
                console.log('Error fetching categories, using empty list.');
                setCategoryOptions([]);
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
            setCategoryOptions([]);
        }
    };

    const loadOptions = () => {
        // Load from localStorage and filter out empty strings
        const itemNames = JSON.parse(localStorage.getItem('itemNameOptions') || '["12A Switch", "16A Switch", "20A Switch", "MCB", "24A Switch"]')
            .filter(item => item && item.trim() !== '' && typeof item === 'string');
        const brands = JSON.parse(localStorage.getItem('brandOptions') || '["Kundan", "Legrand", "Havells", "Schneider", "Orient", "Crompton"]')
            .filter(brand => brand && brand.trim() !== '' && typeof brand === 'string');
        const models = JSON.parse(localStorage.getItem('modelOptions') || '["Natural Cream", "White", "Ivory", "Beige", "Green", "Double color"]')
            .filter(model => model && model.trim() !== '' && typeof model === 'string');
        const types = JSON.parse(localStorage.getItem('typeOptions') || '["Flip Type", "Toggle Type", "Push Button", "Rocker Type", "Flip", "On/off", "1 Lit"]')
            .filter(type => type && type.trim() !== '' && typeof type === 'string');

        setItemNameOptions(itemNames);
        setBrandOptions(brands);
        setModelOptions(models);
        setTypeOptions(types);

        // Also try to fetch from API
        fetchPoItemName();
        fetchPoModel();
        fetchPoBrand();
        fetchPoType();
    };

    const fetchPoItemName = async () => {
        try {
            const response = await fetch('https://backendaab.in/aabuildersDash/api/po_itemNames/getAll');
            if (response.ok) {
                const data = await response.json();
                // Extract item names from API response - same logic as AddItemsToPO
                const extractedNames = data.map(item =>
                    item.itemName || item.poItemName || item.name || item.item_name || ''
                ).filter(name => name !== '');
                
                // Merge with any previously saved item names from localStorage
                const savedItemNames = localStorage.getItem('itemNameOptions');
                const savedNames = savedItemNames ? JSON.parse(savedItemNames) : [];
                
                // Combine API names with saved names, removing duplicates
                const allNames = [...new Set([...extractedNames, ...savedNames])];
                setItemNameOptions(allNames);
            } else {
                console.log('Error fetching item names.');
                // Load from localStorage if API fails
                const savedItemNames = localStorage.getItem('itemNameOptions');
                if (savedItemNames) {
                    setItemNameOptions(JSON.parse(savedItemNames));
                }
            }
        } catch (error) {
            console.error('Error fetching item names:', error);
            // Load from localStorage if API fails
            const savedItemNames = localStorage.getItem('itemNameOptions');
            if (savedItemNames) {
                setItemNameOptions(JSON.parse(savedItemNames));
            }
        }
    };

    const fetchPoModel = async () => {
        try {
            const response = await fetch('https://backendaab.in/aabuildersDash/api/po_model/getAll');
            if (response.ok) {
                const data = await response.json();
                // Extract model names from API response - same logic as AddItemsToPO
                const extractedModels = data.map(item =>
                    item.model || item.poModel || item.modelName || item.name || ''
                ).filter(model => model !== '');
                
                // Merge with any previously saved models from localStorage
                const savedModels = localStorage.getItem('modelOptions');
                const savedModelNames = savedModels ? JSON.parse(savedModels) : [];
                
                // Combine API models with saved models, removing duplicates
                const allModels = [...new Set([...extractedModels, ...savedModelNames])];
                setModelOptions(allModels);
            } else {
                console.log('Error fetching model names.');
                // Load from localStorage if API fails
                const savedModels = localStorage.getItem('modelOptions');
                if (savedModels) {
                    setModelOptions(JSON.parse(savedModels));
                }
            }
        } catch (error) {
            console.error('Error fetching models:', error);
            // Load from localStorage if API fails
            const savedModels = localStorage.getItem('modelOptions');
            if (savedModels) {
                setModelOptions(JSON.parse(savedModels));
            }
        }
    };

    const fetchPoBrand = async () => {
        try {
            const response = await fetch('https://backendaab.in/aabuildersDash/api/po_brand/getAll');
            if (response.ok) {
                const data = await response.json();
                // Extract brand names from API response - filter out empty/null/undefined values
                const extractedBrands = data
                    .map(item => item.brand || item.poBrand || item.brandName || item.name || '')
                    .filter(brand => brand && brand.trim() !== '' && typeof brand === 'string');
                
                // Merge with any previously saved brands from localStorage
                const savedBrands = localStorage.getItem('brandOptions');
                const savedBrandNames = savedBrands ? JSON.parse(savedBrands) : [];
                
                // Filter out empty strings from saved brands as well
                const validSavedBrands = savedBrandNames.filter(brand => 
                    brand && brand.trim() !== '' && typeof brand === 'string'
                );
                
                // Combine API brands with saved brands, removing duplicates and empty values
                const allBrands = [...new Set([...extractedBrands, ...validSavedBrands])]
                    .filter(brand => brand && brand.trim() !== '');
                setBrandOptions(allBrands);
            } else {
                console.log('Error fetching brand names.');
                // Load from localStorage if API fails
                const savedBrands = localStorage.getItem('brandOptions');
                if (savedBrands) {
                    const parsed = JSON.parse(savedBrands);
                    const validBrands = parsed.filter(brand => 
                        brand && brand.trim() !== '' && typeof brand === 'string'
                    );
                    setBrandOptions(validBrands);
                }
            }
        } catch (error) {
            console.error('Error fetching brands:', error);
            // Load from localStorage if API fails
            const savedBrands = localStorage.getItem('brandOptions');
            if (savedBrands) {
                const parsed = JSON.parse(savedBrands);
                const validBrands = parsed.filter(brand => 
                    brand && brand.trim() !== '' && typeof brand === 'string'
                );
                setBrandOptions(validBrands);
            }
        }
    };

    const fetchPoType = async () => {
        try {
            const response = await fetch('https://backendaab.in/aabuildersDash/api/po_type/getAll');
            if (response.ok) {
                const data = await response.json();
                
                // Debug: Log the first item to see its structure
                if (Array.isArray(data) && data.length > 0) {
                    console.log('PO Type API - First item:', data[0]);
                    console.log('PO Type API - First item keys:', Object.keys(data[0]));
                }

                // Extract type names from API response - same logic as AddItemsToPO
                let extractedTypes = [];
                if (Array.isArray(data)) {
                    if (data.length > 0 && typeof data[0] === 'string') {
                        // Array of strings
                        extractedTypes = data.filter(type => type && type.trim() !== '');
                    } else if (data.length > 0 && typeof data[0] === 'object') {
                        // Array of objects - try to extract type field
                        extractedTypes = data.map(item => {
                            if (!item) return '';

                            // Try various field name possibilities
                            const typeValue = item.type ||
                                item.poType ||
                                item.typeName ||
                                item.name ||
                                item.type_name ||
                                item.itemType ||
                                item.value ||
                                item.label ||
                                item.po_type ||
                                '';

                            // If still empty, try to find any string field
                            if (!typeValue) {
                                for (const key in item) {
                                    if (typeof item[key] === 'string' && item[key].trim() !== '') {
                                        return item[key].trim();
                                    }
                                }
                            }

                            return typeValue ? String(typeValue).trim() : '';
                        }).filter(type => type !== '' && type);
                    }
                }

                console.log('Extracted Types:', extractedTypes);

                // Merge with any previously saved types from localStorage
                const savedTypes = localStorage.getItem('typeOptions');
                const savedTypeNames = savedTypes ? JSON.parse(savedTypes) : [];

                // Combine API types with saved types, removing duplicates
                const allTypes = [...new Set([...extractedTypes, ...savedTypeNames])];

                console.log('All Types (API + Saved):', allTypes);

                setTypeOptions(allTypes);
            } else {
                console.log('Error fetching type names.');
                // Load from localStorage if API fails
                const savedTypes = localStorage.getItem('typeOptions');
                if (savedTypes) {
                    setTypeOptions(JSON.parse(savedTypes));
                }
            }
        } catch (error) {
            console.error('Error fetching types:', error);
            // Load from localStorage if API fails
            const savedTypes = localStorage.getItem('typeOptions');
            if (savedTypes) {
                setTypeOptions(JSON.parse(savedTypes));
            }
        }
    };

    const loadItemList = () => {
        const saved = localStorage.getItem('inputDataItems');
        if (saved) {
            try {
                setItemList(JSON.parse(saved));
            } catch (error) {
                console.error('Error loading item list:', error);
            }
        }
    };

    const saveItemList = (list) => {
        localStorage.setItem('inputDataItems', JSON.stringify(list));
    };

    const handleCategorySelect = (selectedCategory) => {
        setCategory(selectedCategory);
        // Don't close the modal when selecting category
    };

    const handleFieldChange = (field, value) => {
        setFormData({ ...formData, [field]: value });

        // Add to options if it's a new value (same logic as AddItemsToPO)
        const optionSetters = {
            itemName: setItemNameOptions,
            model: setModelOptions,
            brand: setBrandOptions,
            type: setTypeOptions,
        };

        const optionArrays = {
            itemName: itemNameOptions,
            model: modelOptions,
            brand: brandOptions,
            type: typeOptions,
        };

        // Only add if value is not empty and is a valid string
        if (value && typeof value === 'string' && value.trim() !== '' && !optionArrays[field].includes(value)) {
            const trimmedValue = value.trim();
            const newOptions = [...optionArrays[field], trimmedValue];
            optionSetters[field](newOptions);
            localStorage.setItem(`${field === 'itemName' ? 'itemName' : field}Options`, JSON.stringify(newOptions));
        }
    };

    const handleAddToList = () => {
        // Check if category is selected first
        if (!category) {
            alert('Please select category first');
            return;
        }

        if (!formData.itemName || !formData.model || !formData.type || !formData.brand) {
            return; // Don't add if required fields are missing
        }

        const newItem = {
            id: Date.now(),
            itemName: formData.itemName,
            model: formData.model,
            type: formData.type,
            brand: formData.brand,
            minQty: formData.minQty || '',
            defaultQty: formData.defaultQty || '',
            category: category
        };

        const updatedList = [...itemList, newItem];
        setItemList(updatedList);
        saveItemList(updatedList);

        // Reset form
        setFormData({
            itemName: '',
            model: '',
            type: '',
            brand: '',
            minQty: '',
            defaultQty: ''
        });
    };


    return (
        <div className="relative w-full min-h-screen bg-white max-w-[360px] mx-auto pb-[80px]" style={{ fontFamily: "'Manrope', sans-serif" }}>
            {/* New Input Section */}
            <div className="px-4 pt-4">
                {/* New Input Header - Sticky */}
                <div className="sticky top-[100px] z-30 bg-white flex items-center justify-between mb-4 border-b border-[#E0E0E0] pb-2 pt-2 -mt-2 shadow-sm">
                    <p className="text-[12px] font-semibold text-black leading-normal">
                        {selectedGroupName || ''}
                    </p>
                    <button
                        onClick={() => setShowCategoryModal(true)}
                        className="text-[12px] font-medium text-black leading-normal"
                    >
                        {category || 'Select Category'}
                    </button>
                </div>

                {/* Form Fields */}
                <div className="space-y-3 mb-4">
                    {/* Item Name */}
                    <div>
                        <p className="text-[12px] font-semibold text-black leading-normal mb-1">
                            Item Name<span className="text-[#eb2f8e]">*</span>
                        </p>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowItemNameModal(true)}
                                className="w-full h-[32px] px-3 border border-[rgba(0,0,0,0.16)] rounded-[8px] text-[12px] font-medium text-black bg-white flex items-center justify-between focus:outline-none"
                                style={{ 
                                    paddingRight: formData.itemName ? '32px' : '12px',
                                    boxSizing: 'border-box'
                                }}
                            >
                                <span className={formData.itemName ? 'text-black' : 'text-[#9E9E9E]'}>
                                    {formData.itemName || '12A Switch'}
                                </span>
                                {!formData.itemName && (
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M3 4.5L6 7.5L9 4.5" stroke="#9E9E9E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                )}
                            </button>
                            {formData.itemName && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleFieldChange('itemName', '');
                                    }}
                                    className="absolute top-1/2 transform -translate-y-1/2 w-5 h-5 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors z-10"
                                    style={{ right: '8px' }}
                                >
                                    <svg 
                                        width="12" 
                                        height="12" 
                                        viewBox="0 0 12 12" 
                                        fill="none" 
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path 
                                            d="M9 3L3 9M3 3L9 9" 
                                            stroke="#000" 
                                            strokeWidth="1.5" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round" 
                                        />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Model */}
                    <div>
                        <p className="text-[12px] font-semibold text-black leading-normal mb-1">
                            Model<span className="text-[#eb2f8e]">*</span>
                        </p>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowModelModal(true)}
                                className="w-full h-[32px] px-3 border border-[rgba(0,0,0,0.16)] rounded-[8px] text-[12px] font-medium text-black bg-white flex items-center justify-between focus:outline-none"
                                style={{ 
                                    paddingRight: formData.model ? '32px' : '12px',
                                    boxSizing: 'border-box'
                                }}
                            >
                                <span className={formData.model ? 'text-black' : 'text-[#9E9E9E]'}>
                                    {formData.model || 'Select Model'}
                                </span>
                                {!formData.model && (
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M3 4.5L6 7.5L9 4.5" stroke="#9E9E9E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                )}
                            </button>
                            {formData.model && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleFieldChange('model', '');
                                    }}
                                    className="absolute top-1/2 transform -translate-y-1/2 w-5 h-5 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors z-10"
                                    style={{ right: '8px' }}
                                >
                                    <svg 
                                        width="12" 
                                        height="12" 
                                        viewBox="0 0 12 12" 
                                        fill="none" 
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path 
                                            d="M9 3L3 9M3 3L9 9" 
                                            stroke="#000" 
                                            strokeWidth="1.5" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round" 
                                        />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Type */}
                    <div>
                        <p className="text-[12px] font-semibold text-black leading-normal mb-1">
                            Type<span className="text-[#eb2f8e]">*</span>
                        </p>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowTypeModal(true)}
                                className="w-full h-[32px] px-3 border border-[rgba(0,0,0,0.16)] rounded-[8px] text-[12px] font-medium text-black bg-white flex items-center justify-between focus:outline-none"
                                style={{ 
                                    paddingRight: formData.type ? '32px' : '12px',
                                    boxSizing: 'border-box'
                                }}
                            >
                                <span className={formData.type ? 'text-black' : 'text-[#9E9E9E]'}>
                                    {formData.type || 'Select Type'}
                                </span>
                                {!formData.type && (
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M3 4.5L6 7.5L9 4.5" stroke="#9E9E9E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                )}
                            </button>
                            {formData.type && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleFieldChange('type', '');
                                    }}
                                    className="absolute top-1/2 transform -translate-y-1/2 w-5 h-5 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors z-10"
                                    style={{ right: '8px' }}
                                >
                                    <svg 
                                        width="12" 
                                        height="12" 
                                        viewBox="0 0 12 12" 
                                        fill="none" 
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path 
                                            d="M9 3L3 9M3 3L9 9" 
                                            stroke="#000" 
                                            strokeWidth="1.5" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round" 
                                        />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-3">
                        {/* Brand */}
                        <div>
                            <p className="text-[12px] font-semibold text-black leading-normal mb-1">
                                Brand<span className="text-[#eb2f8e]">*</span>
                            </p>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setShowBrandModal(true)}
                                    className="w-[120px] h-[32px] px-3 border border-[rgba(0,0,0,0.16)] rounded-[8px] text-[12px] font-medium text-black bg-white flex items-center justify-between focus:outline-none"
                                    style={{ 
                                        paddingRight: formData.brand ? '32px' : '12px',
                                        boxSizing: 'border-box'
                                    }}
                                >
                                    <span className={formData.brand ? 'text-black' : 'text-[#9E9E9E]'}>
                                        {formData.brand || 'Select Brand'}
                                    </span>
                                    {!formData.brand && (
                                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M3 4.5L6 7.5L9 4.5" stroke="#9E9E9E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    )}
                                </button>
                                {formData.brand && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleFieldChange('brand', '');
                                        }}
                                        className="absolute top-1/2 transform -translate-y-1/2 w-5 h-5 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors z-10"
                                        style={{ right: '8px' }}
                                    >
                                        <svg 
                                            width="12" 
                                            height="12" 
                                            viewBox="0 0 12 12" 
                                            fill="none" 
                                            xmlns="http://www.w3.org/2000/svg"
                                        >
                                            <path 
                                                d="M9 3L3 9M3 3L9 9" 
                                                stroke="#000" 
                                                strokeWidth="1.5" 
                                                strokeLinecap="round" 
                                                strokeLinejoin="round" 
                                            />
                                        </svg>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Min Qty */}
                        <div>
                            <p className="text-[12px] font-semibold text-black leading-normal mb-1">
                                Min Qty
                            </p>
                            <input
                                type="text"
                                value={formData.minQty}
                                onChange={(e) => handleFieldChange('minQty', e.target.value)}
                                placeholder="Type Min Qty"
                                className="w-[90px] h-[32px] border border-[rgba(0,0,0,0.16)] rounded-[8px] pl-3 pr-4 text-[12px] font-medium text-black bg-white placeholder:text-[#9E9E9E] focus:outline-none"
                            />
                        </div>
                         {/* Default Qty */}
                    <div>
                        <p className="text-[12px] font-semibold text-black leading-normal mb-1">
                            Default Qty
                        </p>
                        <input
                            type="text"
                            value={formData.defaultQty}
                            onChange={(e) => handleFieldChange('defaultQty', e.target.value)}
                            placeholder="Type Default Qty"
                            className="w-[90px] h-[32px] border border-[rgba(0,0,0,0.16)] rounded-[8px] pl-3 pr-4 text-[12px] font-medium text-black bg-white placeholder:text-[#9E9E9E] focus:outline-none"
                        />
                    </div>
                    </div>

                   
                </div>
                {/* Add to List Button */}
                <button
                    onClick={handleAddToList}
                    disabled={!formData.itemName || !formData.model || !formData.type || !formData.brand}
                    className={`w-[328px] h-[32px] rounded-[8px] flex items-center justify-center gap-2 text-white text-[12px] font-medium transition-colors ${
                        formData.itemName && formData.model && formData.type && formData.brand
                            ? 'bg-black hover:bg-gray-800'
                            : 'bg-[#757575] cursor-not-allowed'
                    }`}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 3V13M3 8H13" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    <span>Add to List</span>
                </button>
            </div>

            {/* Item List Table */}
            {itemList.length > 0 && (
                <div className="px-4 pt-6 pb-4">
                    <div className="border border-[#E0E0E0] rounded-[8px] overflow-hidden">
                        {/* Table Header - Sticky */}
                        <div className="sticky top-[100px] z-30 bg-[#F5F5F5] flex items-center px-3 py-2 border-b border-[#E0E0E0]">
                            <div className="w-[24px] text-[11px] font-semibold text-black">#</div>
                            <div className="flex-1 text-[11px] font-semibold text-black px-2">Item Name</div>
                            <div className="flex-1 text-[11px] font-semibold text-black px-2">Model</div>
                            <div className="flex-1 text-[11px] font-semibold text-black px-2">Type</div>
                            <div className="flex-1 text-[11px] font-semibold text-black px-2">Brand</div>
                        </div>

                        {/* Table Rows */}
                        <div className="divide-y divide-[#E0E0E0]">
                            {itemList.map((item, index) => (
                                <div key={item.id} className="flex items-center px-3 py-2 bg-white">
                                    <div className="w-[24px] text-[12px] font-medium text-black">{index + 1}</div>
                                    <div className="flex-1 text-[12px] font-medium text-black px-2 truncate">{item.itemName}</div>
                                    <div className="flex-1 text-[12px] font-medium text-black px-2 truncate">{item.model}</div>
                                    <div className="flex-1 text-[12px] font-medium text-black px-2 truncate">{item.type}</div>
                                    <div className="flex-1 text-[12px] font-medium text-black px-2 truncate">{item.brand}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Category Select Modal */}
            <CategorySelectModal
                isOpen={showCategoryModal}
                onClose={() => setShowCategoryModal(false)}
                onSelect={handleCategorySelect}
                selectedCategory={category}
                categories={categoryOptions}
                onGroupNameSelect={(groupName) => {
                    setSelectedGroupName(groupName);
                }}
                selectedGroupName={selectedGroupName}
            />

            {/* Item Name Select Modal */}
            <SelectOptionModal
                isOpen={showItemNameModal}
                onClose={() => setShowItemNameModal(false)}
                onSelect={(value) => {
                    handleFieldChange('itemName', value);
                }}
                selectedValue={formData.itemName}
                options={itemNameOptions}
                onAddNew={() => {
                    if (!category) {
                        alert('Please select category first');
                        setShowItemNameModal(false);
                        return;
                    }
                    setShowAddItemNameModal(true);
                }}
                fieldName="Item Name"
            />

            {/* Add Item Name Modal */}
            <AddOptionModal
                isOpen={showAddItemNameModal}
                onClose={() => {
                    setShowAddItemNameModal(false);
                }}
                onAdd={(newName) => {
                    const updatedOptions = [...itemNameOptions, newName];
                    setItemNameOptions(updatedOptions);
                    localStorage.setItem('itemNameOptions', JSON.stringify(updatedOptions));
                    handleFieldChange('itemName', newName);
                    setShowAddItemNameModal(false);
                }}
                existingOptions={itemNameOptions}
                fieldName="Item Name"
            />

            {/* Model Select Modal */}
            <SelectOptionModal
                isOpen={showModelModal}
                onClose={() => setShowModelModal(false)}
                onSelect={(value) => {
                    handleFieldChange('model', value);
                }}
                selectedValue={formData.model}
                options={modelOptions}
                onAddNew={() => {
                    if (!category) {
                        alert('Please select category first');
                        setShowModelModal(false);
                        return;
                    }
                    setShowAddModelModal(true);
                }}
                fieldName="Model"
            />

            {/* Add Model Modal */}
            <AddOptionModal
                isOpen={showAddModelModal}
                onClose={() => {
                    setShowAddModelModal(false);
                }}
                onAdd={(newModel) => {
                    const updatedOptions = [...modelOptions, newModel];
                    setModelOptions(updatedOptions);
                    localStorage.setItem('modelOptions', JSON.stringify(updatedOptions));
                    handleFieldChange('model', newModel);
                    setShowAddModelModal(false);
                }}
                existingOptions={modelOptions}
                fieldName="Model"
            />

            {/* Type Select Modal */}
            <SelectOptionModal
                isOpen={showTypeModal}
                onClose={() => setShowTypeModal(false)}
                onSelect={(value) => {
                    handleFieldChange('type', value);
                }}
                selectedValue={formData.type}
                options={typeOptions}
                onAddNew={() => {
                    if (!category) {
                        alert('Please select category first');
                        setShowTypeModal(false);
                        return;
                    }
                    setShowAddTypeModal(true);
                }}
                fieldName="Type"
            />

            {/* Add Type Modal */}
            <AddOptionModal
                isOpen={showAddTypeModal}
                onClose={() => {
                    setShowAddTypeModal(false);
                }}
                onAdd={(newType) => {
                    const updatedOptions = [...typeOptions, newType];
                    setTypeOptions(updatedOptions);
                    localStorage.setItem('typeOptions', JSON.stringify(updatedOptions));
                    handleFieldChange('type', newType);
                    setShowAddTypeModal(false);
                }}
                existingOptions={typeOptions}
                fieldName="Type"
            />

            {/* Brand Select Modal */}
            <SelectOptionModal
                isOpen={showBrandModal}
                onClose={() => setShowBrandModal(false)}
                onSelect={(value) => {
                    handleFieldChange('brand', value);
                }}
                selectedValue={formData.brand}
                options={brandOptions}
                onAddNew={() => {
                    if (!category) {
                        alert('Please select category first');
                        setShowBrandModal(false);
                        return;
                    }
                    setShowAddBrandModal(true);
                }}
                fieldName="Brand"
            />

            {/* Add Brand Modal */}
            <AddOptionModal
                isOpen={showAddBrandModal}
                onClose={() => {
                    setShowAddBrandModal(false);
                }}
                onAdd={(newBrand) => {
                    const updatedOptions = [...brandOptions, newBrand];
                    setBrandOptions(updatedOptions);
                    localStorage.setItem('brandOptions', JSON.stringify(updatedOptions));
                    handleFieldChange('brand', newBrand);
                    setShowAddBrandModal(false);
                }}
                existingOptions={brandOptions}
                fieldName="Brand"
            />
        </div>
    );
};

export default InputData;
