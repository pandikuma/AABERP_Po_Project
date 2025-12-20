import React, { useState, useEffect } from 'react';
import CategorySelectModal from './CategorySelectModal';
import SearchableDropdown from './SearchableDropdown';

const AddItemsToPO = ({ isOpen, onClose, onAdd, initialData = {}, selectedCategory = '', onCategoryChange }) => {
  const [formData, setFormData] = useState({
    itemName: initialData.itemName || '',
    model: initialData.model || '',
    brand: initialData.brand || '',
    type: initialData.type || '',
    quantity: initialData.quantity || '',
    category: initialData.category || selectedCategory || '',
  });

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [quantityError, setQuantityError] = useState('');

  // State for PO item names from API
  const [poItemName, setPoItemName] = useState([]);

  // State for PO model from API
  const [poModel, setPoModel] = useState([]);

  // State for PO brand from API
  const [poBrand, setPoBrand] = useState([]);

  // State for PO type from API
  const [poType, setPoType] = useState([]);

  // State for categories (with IDs) from API
  const [categoryOptions, setCategoryOptions] = useState([]);

  // Store options for each field (could be loaded from localStorage or API)
  const [itemNameOptions, setItemNameOptions] = useState([]);
  const [modelOptions, setModelOptions] = useState([]);
  const [brandOptions, setBrandOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]); // Default types until API loads

  // Fetch PO item names from API
  useEffect(() => {
    fetchPoItemName();
  }, []);

  const fetchPoItemName = async () => {
    try {
      const response = await fetch('https://backendaab.in/aabuildersDash/api/po_itemNames/getAll');
      if (response.ok) {
        const data = await response.json();
        setPoItemName(data);
        // Extract item names from API response
        // Assuming the data has itemName, poItemName, or name field
        const extractedNames = data.map(item =>
          item.itemName || item.poItemName || item.name || item.item_name || ''
        ).filter(name => name !== '');

        // Merge with any previously saved item names from localStorage (user-created items)
        const savedItemNames = localStorage.getItem('itemNameOptions');
        const savedNames = savedItemNames ? JSON.parse(savedItemNames) : [];

        // Combine API names with saved names, removing duplicates
        const allNames = [...new Set([...extractedNames, ...savedNames])];
        setItemNameOptions(allNames);
      } else {
        console.log('Error fetching tile area names.');
        // Load from localStorage if API fails
        const savedItemNames = localStorage.getItem('itemNameOptions');
        if (savedItemNames) {
          setItemNameOptions(JSON.parse(savedItemNames));
        }
      }
    } catch (error) {
      console.error('Error:', error);
      // Load from localStorage if API fails
      const savedItemNames = localStorage.getItem('itemNameOptions');
      if (savedItemNames) {
        setItemNameOptions(JSON.parse(savedItemNames));
      }
    }
  };

  // Fetch PO model from API
  useEffect(() => {
    fetchPoModel();
  }, []);

  const fetchPoModel = async () => {
    try {
      const response = await fetch('https://backendaab.in/aabuildersDash/api/po_model/getAll');
      if (response.ok) {
        const data = await response.json();
        setPoModel(data);
        // Extract model names from API response
        // Assuming the data has model, poModel, modelName, or name field
        const extractedModels = data.map(item =>
          item.model || item.poModel || item.modelName || item.name || ''
        ).filter(model => model !== '');

        // Merge with any previously saved models from localStorage (user-created items)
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
      console.error('Error:', error);
      // Load from localStorage if API fails
      const savedModels = localStorage.getItem('modelOptions');
      if (savedModels) {
        setModelOptions(JSON.parse(savedModels));
      }
    }
  };

  // Fetch PO brand from API
  useEffect(() => {
    fetchPoBrand();
  }, []);

  const fetchPoBrand = async () => {
    try {
      const response = await fetch('https://backendaab.in/aabuildersDash/api/po_brand/getAll');
      if (response.ok) {
        const data = await response.json();
        setPoBrand(data);
        // Extract brand names from API response
        // Assuming the data has brand, poBrand, brandName, or name field
        const extractedBrands = data.map(item =>
          item.brand || item.poBrand || item.brandName || item.name || ''
        ).filter(brand => brand !== '');

        // Merge with any previously saved brands from localStorage (user-created items)
        const savedBrands = localStorage.getItem('brandOptions');
        const savedBrandNames = savedBrands ? JSON.parse(savedBrands) : [];

        // Combine API brands with saved brands, removing duplicates
        const allBrands = [...new Set([...extractedBrands, ...savedBrandNames])];
        setBrandOptions(allBrands);
      } else {
        console.log('Error fetching brand names.');
        // Load from localStorage if API fails
        const savedBrands = localStorage.getItem('brandOptions');
        if (savedBrands) {
          setBrandOptions(JSON.parse(savedBrands));
        }
      }
    } catch (error) {
      console.error('Error:', error);
      // Load from localStorage if API fails
      const savedBrands = localStorage.getItem('brandOptions');
      if (savedBrands) {
        setBrandOptions(JSON.parse(savedBrands));
      }
    }
  };

  // Fetch PO type from API
  useEffect(() => {
    fetchPoType();
  }, []);

  const fetchPoType = async () => {
    try {
      const response = await fetch('https://backendaab.in/aabuildersDash/api/po_type/getAll');
      if (response.ok) {
        const data = await response.json();
        setPoType(data);

        // Debug: Log the first item to see its structure
        if (Array.isArray(data) && data.length > 0) {
          console.log('PO Type API - First item:', data[0]);
          console.log('PO Type API - First item keys:', Object.keys(data[0]));
          console.log('PO Type API - First item values:', Object.values(data[0]));
        }

        // Extract type names from API response
        // Check if data is an array
        let extractedTypes = [];
        if (Array.isArray(data)) {
          if (data.length > 0 && typeof data[0] === 'string') {
            // Array of strings
            extractedTypes = data.filter(type => type && type.trim() !== '');
          } else if (data.length > 0 && typeof data[0] === 'object') {
            // Array of objects - try to extract type field
            // First, let's see what fields exist by checking the first item
            const firstItem = data[0];
            const allKeys = Object.keys(firstItem || {});
            console.log('Available keys in first item:', allKeys);

            // Try to find a field that contains a string value (likely the type name)
            // Check common patterns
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
                item.typeName ||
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

        // Merge with any previously saved types from localStorage (user-created items)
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
      console.error('Error:', error);
      // Load from localStorage if API fails
      const savedTypes = localStorage.getItem('typeOptions');
      if (savedTypes) {
        setTypeOptions(JSON.parse(savedTypes));
      }
    }
  };

  // Fetch categories with IDs (used to send category_id)
  useEffect(() => {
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
    fetchPoCategory();
  }, []);

  // Save options to localStorage when they change
  const saveOptions = (field, newOptions) => {
    localStorage.setItem(`${field}Options`, JSON.stringify(newOptions));
  };

  // Keep form data in sync when an item is opened for editing
  useEffect(() => {
    setFormData({
      itemName: initialData.itemName || '',
      model: initialData.model || '',
      brand: initialData.brand || '',
      type: initialData.type || '',
      quantity: initialData.quantity || '',
      category: initialData.category || selectedCategory || '',
    });
  }, [initialData, selectedCategory]);

  if (!isOpen) return null;

  const handleQuantityChange = (e) => {
    const value = e.target.value;
    setFormData({ ...formData, quantity: value });

    if (value && isNaN(value)) {
      setQuantityError('Please Enter Valid Quantity');
    } else {
      setQuantityError('');
    }
  };

  const handleCategorySelect = (category) => {
    setFormData({ ...formData, category });
    // Update parent component to persist category
    if (onCategoryChange) {
      onCategoryChange(category);
    }
    setShowCategoryModal(false);
  };

  // Helper: find an id from an array of objects by matching any of the provided name fields
  const findIdByLabel = (list, value, nameFields = []) => {
    if (!value || !Array.isArray(list)) return null;
    const target = value.toLowerCase().trim();
    const match = list.find(item =>
      nameFields.some(field => (item?.[field] || '').toString().toLowerCase().trim() === target)
    );
    return match ? (match.id || match._id || null) : null;
  };

  const handleFieldSelect = (field, value) => {
    // Check if category is required for this field
    const fieldsRequiringCategory = ['itemName', 'model', 'brand', 'type'];
    const currentCategory = formData.category || selectedCategory;
    
    if (fieldsRequiringCategory.includes(field) && !currentCategory) {
      const fieldNames = {
        itemName: 'Item Name',
        model: 'Model',
        brand: 'Brand',
        type: 'Type'
      };
      alert(`Please select a category first before selecting ${fieldNames[field]}.`);
      return; // Don't allow selection without category
    }

    setFormData({ ...formData, [field]: value });

    // Add to options if it's a new value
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

    if (!optionArrays[field].includes(value)) {
      const newOptions = [...optionArrays[field], value];
      optionSetters[field](newOptions);
      saveOptions(field, newOptions);
    }
  };

  const handleFieldAddNew = (field, value) => {
    handleFieldSelect(field, value);
  };

  const handleAdd = () => {
    if (!formData.quantity || isNaN(formData.quantity)) {
      setQuantityError('Please Enter Valid Quantity');
      return;
    }

    // Resolve IDs for the selected values
    const resolvedItemId =
      initialData.itemId ||
      findIdByLabel(poItemName, formData.itemName, ['itemName', 'poItemName', 'name', 'item_name']);
    const resolvedModelId =
      initialData.modelId ||
      findIdByLabel(poModel, formData.model, ['model', 'poModel', 'modelName', 'name']);
    const resolvedBrandId =
      initialData.brandId ||
      findIdByLabel(poBrand, formData.brand, ['brand', 'poBrand', 'brandName', 'name']);
    const resolvedTypeId =
      initialData.typeId ||
      findIdByLabel(poType, formData.type, ['type', 'poType', 'typeName', 'name', 'typeColor']);

    let resolvedCategoryId =
      initialData.categoryId ||
      findIdByLabel(categoryOptions, formData.category, ['label', 'name', 'categoryName', 'category']);
    if (!resolvedCategoryId && categoryOptions.length > 0) {
      resolvedCategoryId = categoryOptions[0].id || null;
    }

    onAdd({
      ...formData,
      itemId: resolvedItemId || null,
      modelId: resolvedModelId || null,
      brandId: resolvedBrandId || null,
      typeId: resolvedTypeId || null,
      categoryId: resolvedCategoryId || null,
    });
    // Clear all fields after adding, but preserve category
    const categoryToPreserve = formData.category || selectedCategory;
    setFormData({
      itemName: '',
      model: '',
      brand: '',
      type: '',
      quantity: '',
      category: categoryToPreserve, // Preserve current selection
    });
    setQuantityError('');
    // Don't close the popup - let user close manually or continue adding items
  };

  const handleBackdropClick = (e) => {
    // Close modal if clicking on the backdrop (not on the modal content)
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-end justify-center"
        style={{ fontFamily: "'Manrope', sans-serif" }}
        onClick={handleBackdropClick}
      >
        <div className="bg-white w-full max-w-[360px] h-[422px] rounded-tl-[16px] rounded-tr-[16px] relative z-50" onClick={(e) => e.stopPropagation()}>
          {/* Header with Title and Category */}
          <div className="flex items-center justify-between px-6 pt-5 pb-4">
            {/* Title on the left */}
            <p className="text-[16px] font-medium text-black leading-normal">
              Add Items to PO
            </p>
            {/* Category label on the right */}
          <button
            onClick={() => setShowCategoryModal(true)}
              className="text-[16px] font-semibold text-[#575757] underline decoration-solid"
              style={{ textUnderlinePosition: 'from-font' }}
            >
            {(formData.category || selectedCategory) || 'Select Category'}
            </button>
          </div>

          {/* Form fields - All fields are enabled and can be used independently of category selection */}
          <div className="px-6 pb-32">
            {/* Item Name - Can be selected without category */}
            <div className="mb-[10px] relative">
              <p className="text-[13px] font-medium text-black mb-1 leading-normal">
                Item Name<span className="text-[#eb2f8e]">*</span>
              </p>
              <SearchableDropdown
                value={formData.itemName}
                onChange={(value) => handleFieldSelect('itemName', value)}
                onAddNew={(value) => handleFieldAddNew('itemName', value)}
                options={itemNameOptions}
                placeholder="12A Switch"
                fieldName="Item Name"
                showAllOptions={true}
              />
            </div>

            {/* Model - Can be selected without category */}
            <div className="mb-[10px] relative">
              <p className="text-[13px] font-medium text-black mb-1 leading-normal">
                Model<span className="text-[#eb2f8e]">*</span>
              </p>
              <SearchableDropdown
                value={formData.model}
                onChange={(value) => handleFieldSelect('model', value)}
                onAddNew={(value) => handleFieldAddNew('model', value)}
                options={modelOptions}
                placeholder="Natural Cream"
                fieldName="Model"
                showAllOptions={true}
              />
            </div>

            {/* Brand - Can be selected without category */}
            <div className="mb-[10px] relative">
              <p className="text-[13px] font-medium text-black mb-1 leading-normal">
                Brand<span className="text-[#eb2f8e]">*</span>
              </p>
              <SearchableDropdown
                value={formData.brand}
                onChange={(value) => handleFieldSelect('brand', value)}
                onAddNew={(value) => handleFieldAddNew('brand', value)}
                options={brandOptions}
                placeholder="Kundan"
                fieldName="Brand"
                showAllOptions={true}
              />
            </div>

            {/* Type and Quantity row */}
            <div className="flex gap-3 mb-10">
              {/* Type - Can be selected without category */}
              <div className="w-full relative">
                <p className="text-[13px] font-medium text-black mb-1 leading-normal">
                  Type<span className="text-[#eb2f8e]">*</span>
                </p>
                <SearchableDropdown
                  value={formData.type}
                  onChange={(value) => handleFieldSelect('type', value)}
                  onAddNew={(value) => handleFieldAddNew('type', value)}
                  options={typeOptions}
                  placeholder="Flip Type"
                  className="w-full h-[32px]"
                  fieldName="Type"
                  showAllOptions={true}
                />
              </div>

              {/* Quantity */}
              <div className="w-full relative">
                <p className="text-[13px] font-medium text-black mb-1 leading-normal">
                  Quantity<span className="text-[#eb2f8e]">*</span>
                </p>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.quantity}
                    onChange={handleQuantityChange}
                    className={`w-full h-[32px] border rounded-[8px] px-3 text-[12px] font-medium bg-white focus:outline-none ${quantityError ? 'border-[#e06256] text-black' : 'border-[#d6d6d6] text-[#a6a5a6]'
                      }`}
                    placeholder="Enter"
                  />
                  {quantityError && (
                    <p className="absolute -bottom-5 left-0 text-[10px] text-[#f57368] leading-normal">
                      {quantityError}
                    </p>
                  )}
                </div>
              </div>
            </div>
            {/* Buttons */}
            <div className=" bottom-6 flex gap-4">
              <button
                onClick={onClose}
                className="w-[175px] h-[40px] border border-[#949494] rounded-[8px] text-[14px] font-bold text-[#363636] bg-white leading-normal"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                className="w-[175px] h-[40px] bg-black border border-[#f4ede2] rounded-[8px] text-[14px] font-bold text-white leading-normal"
              >
                Add
              </button>
            </div>
          </div>


        </div>
      </div>

      <CategorySelectModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        onSelect={handleCategorySelect}
        selectedCategory={formData.category || selectedCategory}
        categories={categoryOptions}
      />
    </>
  );
};

export default AddItemsToPO;

