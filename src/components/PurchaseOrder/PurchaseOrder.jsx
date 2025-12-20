import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import Header from './Header';
import Tabs from './Tabs';
import BottomNav from './BottomNav';
import AddButton from './AddButton';
import AddItemsToPO from './AddItemsToPO';
import ItemCard from './ItemCard';
import DatePickerModal from './DatePickerModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import SearchResults from './SearchResults';
import SearchableDropdown from './SearchableDropdown';
import History from './History';
import SelectVendorModal from './SelectVendorModal';
import InputData from './InputData';
import SearchItemsModal from './SearchItemsModal';
import Summary from './Summary';
import editIcon from '../Images/edit.png';

const PurchaseOrder = ({ user, onLogout }) => {
  // Load activeTab from localStorage on mount, default to 'create'
  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = localStorage.getItem('activeTab');
    return savedTab || 'create';
  });
  const [showAddItems, setShowAddItems] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showInchargeModal, setShowInchargeModal] = useState(false);
  const [showSearchItemsModal, setShowSearchItemsModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(''); // Store selected category to persist across modal opens
  
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0]; // YYYY-MM-DD (best for input[type="date"])
  };
  const formatDate = (date) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-GB'); // DD/MM/YYYY
  };
  
  const [poData, setPoData] = useState({
    poNumber: '',
    date: formatDate(getTodayDate()),   // current date by default
    vendorName: '',
    projectName: '',
    projectIncharge: '',
    contact: '',
    created_by: '', // For PDF footer
  });
  

  // State to track selected vendor, site, and incharge with IDs
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedSite, setSelectedSite] = useState(null);
  const [selectedIncharge, setSelectedIncharge] = useState(null);

  const [items, setItems] = useState([]);
  const [hasOpenedAdd, setHasOpenedAdd] = useState(false); // track if + page has been opened
  const [isEditMode, setIsEditMode] = useState(false); // track if in edit mode
  const [isEditFromHistory, setIsEditFromHistory] = useState(false); // track if edit came from History page
  const [isViewOnlyFromHistory, setIsViewOnlyFromHistory] = useState(false); // track if viewing from History page (read-only with PDF)
  const [expandedItemId, setExpandedItemId] = useState(null); // track which item card is expanded
  const [swipeStates, setSwipeStates] = useState({}); // track swipe state per item
  const previousVendorName = useRef(poData.vendorName); // Track previous vendor name
  const previousVendorId = useRef(null); // Track previous vendor ID to detect actual changes
  const [isPdfGenerated, setIsPdfGenerated] = useState(false); // track if PDF has been generated
  const [pdfBlob, setPdfBlob] = useState(null); // store generated PDF blob
  
  // State for vendor name options from API
  const [vendorNameOptions, setVendorNameOptions] = useState([]);
  
  // State for project name options from API
  const [siteOptions, setSiteOptions] = useState([]);
  
  // State for employee list options from API
  const [employeeList, setEmployeeList] = useState([]);
  
  // State for PO item options from API (with IDs for lookup)
  const [poItemName, setPoItemName] = useState([]);
  const [poModel, setPoModel] = useState([]);
  const [poBrand, setPoBrand] = useState([]);
  const [poType, setPoType] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  
  // Check if we're in empty/home state
  const isEmptyState = !poData.vendorName && !poData.projectName && !poData.projectIncharge && items.length === 0 && !isEditMode;

  // Check if all required fields are filled (for enabling AddButton)
  const areFieldsFilled = poData.vendorName && poData.projectName && poData.projectIncharge;

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Helper function to find name by ID from API data
  const findNameById = (dataArray, id, fieldName) => {
    if (!id || !dataArray || !Array.isArray(dataArray)) return '';
    // Convert both IDs to strings for comparison to handle number/string mismatches
    const idStr = String(id);
    const found = dataArray.find(item => {
      const itemId = String(item.id || item._id || '');
      return itemId === idStr;
    });
    return found ? (found[fieldName] || found.name || '') : '';
  };

  // Normalize string for case/space-insensitive comparison
  const normalize = (value) => (value || '').toString().trim().toLowerCase();

  // Resolve category id from a category name/value using current options
  const resolveCategoryId = (categoryName) => {
    if (!categoryName || !categoryOptions || !categoryOptions.length) return null;
    const target = normalize(categoryName);
    const found = categoryOptions.find(cat => {
      const label = normalize(cat.label);
      const val = normalize(cat.value);
      const name = normalize(cat.name);
      const catName = normalize(cat.categoryName);
      return label === target || val === target || name === target || catName === target;
    });
    return found ? (found.id || found._id || null) : null;
  };

  // Listen for editPO event from History component
  useEffect(() => {
    const handleEditPO = (event) => {
      const po = event.detail;
      if (po) {
        // Find vendor by name to set selectedVendor
        const vendorOption = vendorNameOptions.find(opt => opt.value === po.vendorName);
        if (vendorOption) {
          // Set previous vendor ID BEFORE setting selectedVendor to preserve PO number
          // This ensures the useEffect doesn't update PO number when loading from History
          previousVendorId.current = vendorOption.id;
          setSelectedVendor({ id: vendorOption.id, name: po.vendorName });
        }
        
        // Extract eno and display as #eno format (this event only fires when editing from History)
        let displayPoNumber = po.poNumber || '';
        if (po.eno) {
          // Use eno directly to show as #eno format
          displayPoNumber = `#${po.eno}`;
        } else if (po.poNumber && po.poNumber.includes(' - ')) {
          // Extract eno from "PO - YYYY - eno" format
          const parts = po.poNumber.split(' - ');
          if (parts.length >= 3) {
            displayPoNumber = `#${parts[2]}`;
          }
        }
        
        // Load PO data into form, preserving original ID and creation date
        setPoData({
          poNumber: displayPoNumber,
          date: po.date || '10/11/2025',
          vendorName: po.vendorName || '',
          projectName: po.projectName || '',
          projectIncharge: po.projectIncharge || '',
          contact: po.contact || '',
          created_by: po.created_by || (user && user.username) || '',
          paymentStatus: po.paymentStatus || 'Unpaid',
          originalId: po.id, // Preserve original ID for updating
          originalCreatedAt: po.createdAt, // Preserve original creation date
          originalClientId: po.client_id || po.clientId || null,
          originalSiteInchargeId: po.site_incharge_id || po.siteInchargeId || null,
          originalSiteInchargeMobileNumber: po.site_incharge_mobile_number || po.contact || null,
        });
        
        // Restore selected site (client) if we have its ID
        const clientId = po.client_id || po.clientId || null;
        if (clientId && siteOptions && siteOptions.length > 0) {
          const siteOpt = siteOptions.find(s => String(s.id) === String(clientId));
          if (siteOpt) {
            setSelectedSite({ id: siteOpt.id, name: siteOpt.value });
          }
        }
        
        // Restore selected incharge if we have its ID
        const inchargeId = po.site_incharge_id || po.siteInchargeId || null;
        if (inchargeId && employeeList && employeeList.length > 0) {
          const emp = employeeList.find(e => String(e.id) === String(inchargeId));
          if (emp) {
            setSelectedIncharge({
              id: emp.id,
              name: emp.employeeName || emp.name || emp.fullName || emp.employee_name || '',
              mobileNumber: emp.employee_mobile_number || emp.mobileNumber || emp.mobile_number || emp.contact || ''
            });
          }
        }

        // Ensure items have proper id field and all required fields for ItemCard component
        const itemsWithIds = (po.items || []).map((item, index) => {
          console.log('Processing item from history:', item);
          
          // Extract item name - check if it already includes category (format: "ItemName, Category")
          // Prefer explicit item_id / itemId over generic id (which might be purchaseTable row id)
          const rawItemId = item.itemId || item.item_id || item.itemId || null;
          let itemId = rawItemId || item.id || null;
          let itemName = item.name || item.itemName || '';
          let category = '';
          const existingCategoryId = item.categoryId || item.category_id || null;

          // If backend sent name as just the numeric ID (e.g. "12"), treat it as missing
          if (itemName && rawItemId && normalize(itemName) === String(rawItemId)) {
            itemName = '';
          }
          
          // If name includes comma, split it (format: "ItemName, Category")
          if (itemName && itemName.includes(',')) {
            const parts = itemName.split(',');
            itemName = parts[0].trim();
            category = parts[1] ? parts[1].trim() : '';
          }
          
          // If name is empty but we have itemId, look it up from poItemName API data
          if (!itemName && rawItemId && poItemName && poItemName.length > 0) {
            itemName = findNameById(poItemName, rawItemId, 'itemName') || 
                       findNameById(poItemName, rawItemId, 'name') || '';
          }
          if (!itemId && itemName && poItemName && poItemName.length > 0) {
            const foundItem = poItemName.find(i => {
              const label = (i.itemName || i.name || '').toLowerCase().trim();
              return label === itemName.toLowerCase().trim();
            });
            itemId = foundItem ? (foundItem.id || foundItem._id) : null;
          }
          
          // Look up category from categoryId if not already extracted
          let resolvedCategoryId = existingCategoryId;
          if (!category && existingCategoryId && categoryOptions && categoryOptions.length > 0) {
            const categoryOption = categoryOptions.find(cat => String(cat.id) === String(existingCategoryId));
            category = categoryOption ? categoryOption.label : '';
          }
          // Fallback category
          if (!category) {
            category = '';
          }
          if (!resolvedCategoryId && category && categoryOptions && categoryOptions.length > 0) {
            const foundCategory = categoryOptions.find(cat => {
              const label = (cat.label || cat.name || cat.categoryName || '').toLowerCase().trim();
              return label === category.toLowerCase().trim();
            });
            resolvedCategoryId = foundCategory ? (foundCategory.id || foundCategory._id) : null;
          }
          
          // Reconstruct name with category (format: "ItemName, Category")
          const fullName = itemName ? `${itemName}, ${category}` : '';
          
          // Handle brand - check multiple possible fields and look up from API if needed
          let brand = item.brand || item.brandName || '';
          let brandId = item.brandId || item.brand_id || null;
          if (!brand && item.brandId && poBrand && poBrand.length > 0) {
            brand = findNameById(poBrand, item.brandId, 'brand') || 
                    findNameById(poBrand, item.brandId, 'brandName') || 
                    findNameById(poBrand, item.brandId, 'name') || '';
          }
          
          // Handle model - check multiple possible fields and look up from API if needed
          let model = item.model || item.modelName || '';
          let modelId = item.modelId || item.model_id || null;
          if (!model && item.modelId && poModel && poModel.length > 0) {
            model = findNameById(poModel, item.modelId, 'model') || 
                    findNameById(poModel, item.modelId, 'modelName') || 
                    findNameById(poModel, item.modelId, 'name') || '';
          }
          
          // Handle type - check multiple possible fields and look up from API if needed
          let type = item.type || item.typeName || item.typeColor || '';
          let typeId = item.typeId || item.type_id || null;
          if (!type && item.typeId && poType && poType.length > 0) {
            type = findNameById(poType, item.typeId, 'typeColor') || 
                   findNameById(poType, item.typeId, 'type') || 
                   findNameById(poType, item.typeId, 'typeName') || 
                   findNameById(poType, item.typeId, 'name') || '';
          }
          if (!typeId && type && poType && poType.length > 0) {
            const foundType = poType.find(t => {
              const label = (t.typeColor || t.type || t.typeName || t.name || '').toLowerCase().trim();
              return label === type.toLowerCase().trim();
            });
            typeId = foundType ? (foundType.id || foundType._id) : null;
          }
          
          // Handle price - calculate from amount if needed
          let price = item.price || 0;
          if (!price && item.amount && item.quantity) {
            price = item.amount / item.quantity;
          }
          
          const transformedItem = {
            ...item,
            id: item.id || item.itemId || `item-${index + 1}`,
            // Preserve underlying purchase table row id for editing via API
            tableRowId: item.id || null,
            name: fullName,
            brand: brand,
            model: model,
            type: type,
            quantity: item.quantity || 0,
            price: price,
            category: category,
            itemId: itemId,
            brandId: brandId,
            modelId: modelId,
            typeId: typeId,
            categoryId: resolvedCategoryId,
          };
          
          console.log('Transformed item:', transformedItem);
          return transformedItem;
        });
        setItems(itemsWithIds);
        setIsEditMode(true);
        setIsEditFromHistory(true); // Mark that edit came from History page
        setHasOpenedAdd(po.items && po.items.length > 0);
        setIsPdfGenerated(false);
        setPdfBlob(null);
        // Switch to create tab
        setActiveTab('create');
      }
    };

    window.addEventListener('editPO', handleEditPO);
    return () => {
      window.removeEventListener('editPO', handleEditPO);
    };
  }, [user, vendorNameOptions, poItemName, poBrand, poModel, poType, categoryOptions]);

  // Listen for viewPO event from History component (view mode with PDF generation)
  useEffect(() => {
    const handleViewPO = (event) => {
      const po = event.detail;
      if (po) {
        // Find vendor by name to set selectedVendor
        const vendorOption = vendorNameOptions.find(opt => opt.value === po.vendorName);
        if (vendorOption) {
          // Set previous vendor ID BEFORE setting selectedVendor to preserve PO number
          // This ensures the useEffect doesn't update PO number when loading from History
          previousVendorId.current = vendorOption.id;
          setSelectedVendor({ id: vendorOption.id, name: po.vendorName });
        }
        
        // Extract eno and display as #eno format
        let displayPoNumber = po.poNumber || '';
        if (po.eno) {
          displayPoNumber = `#${po.eno}`;
        } else if (po.poNumber && po.poNumber.includes(' - ')) {
          const parts = po.poNumber.split(' - ');
          if (parts.length >= 3) {
            displayPoNumber = `#${parts[2]}`;
          }
        }
        
        // Load PO data into form
        setPoData({
          poNumber: displayPoNumber,
          date: po.date || '10/11/2025',
          vendorName: po.vendorName || '',
          projectName: po.projectName || '',
          projectIncharge: po.projectIncharge || '',
          contact: po.contact || '',
          created_by: po.created_by || (user && user.username) || '',
          paymentStatus: po.paymentStatus || 'Unpaid',
          originalId: po.id,
          originalCreatedAt: po.createdAt,
          originalClientId: po.client_id || po.clientId || null,
          originalSiteInchargeId: po.site_incharge_id || po.siteInchargeId || null,
          originalSiteInchargeMobileNumber: po.site_incharge_mobile_number || po.contact || null,
        });
        
        // Restore selected site (client) if we have its ID
        const clientId = po.client_id || po.clientId || null;
        if (clientId && siteOptions && siteOptions.length > 0) {
          const siteOpt = siteOptions.find(s => String(s.id) === String(clientId));
          if (siteOpt) {
            setSelectedSite({ id: siteOpt.id, name: siteOpt.value });
          }
        }
        
        // Restore selected incharge if we have its ID
        const inchargeId = po.site_incharge_id || po.siteInchargeId || null;
        if (inchargeId && employeeList && employeeList.length > 0) {
          const emp = employeeList.find(e => String(e.id) === String(inchargeId));
          if (emp) {
            setSelectedIncharge({
              id: emp.id,
              name: emp.employeeName || emp.name || emp.fullName || emp.employee_name || '',
              mobileNumber: emp.employee_mobile_number || emp.mobileNumber || emp.mobile_number || emp.contact || ''
            });
          }
        }

        // Process items similar to editPO handler
        const itemsWithIds = (po.items || []).map((item, index) => {
          const rawItemId = item.itemId || item.item_id || item.itemId || null;
          let itemId = rawItemId || item.id || null;
          let itemName = item.name || item.itemName || '';
          let category = '';
          const existingCategoryId = item.categoryId || item.category_id || null;

          if (itemName && rawItemId && normalize(itemName) === String(rawItemId)) {
            itemName = '';
          }
          
          if (itemName && itemName.includes(',')) {
            const parts = itemName.split(',');
            itemName = parts[0].trim();
            category = parts[1] ? parts[1].trim() : '';
          }
          
          if (!itemName && rawItemId && poItemName && poItemName.length > 0) {
            itemName = findNameById(poItemName, rawItemId, 'itemName') || 
                       findNameById(poItemName, rawItemId, 'name') || '';
          }
          if (!itemId && itemName && poItemName && poItemName.length > 0) {
            const foundItem = poItemName.find(i => {
              const label = (i.itemName || i.name || '').toLowerCase().trim();
              return label === itemName.toLowerCase().trim();
            });
            itemId = foundItem ? (foundItem.id || foundItem._id) : null;
          }
          
          let resolvedCategoryId = existingCategoryId;
          if (!category && existingCategoryId && categoryOptions && categoryOptions.length > 0) {
            const categoryOption = categoryOptions.find(cat => String(cat.id) === String(existingCategoryId));
            category = categoryOption ? categoryOption.label : '';
          }
          if (!category) {
            category = '';
          }
          if (!resolvedCategoryId && category && categoryOptions && categoryOptions.length > 0) {
            const foundCategory = categoryOptions.find(cat => {
              const label = (cat.label || cat.name || cat.categoryName || '').toLowerCase().trim();
              return label === category.toLowerCase().trim();
            });
            resolvedCategoryId = foundCategory ? (foundCategory.id || foundCategory._id) : null;
          }
          
          const fullName = itemName ? `${itemName}, ${category}` : '';
          
          let brand = item.brand || item.brandName || '';
          let brandId = item.brandId || item.brand_id || null;
          if (!brand && item.brandId && poBrand && poBrand.length > 0) {
            brand = findNameById(poBrand, item.brandId, 'brand') || 
                    findNameById(poBrand, item.brandId, 'brandName') || 
                    findNameById(poBrand, item.brandId, 'name') || '';
          }
          
          let model = item.model || item.modelName || '';
          let modelId = item.modelId || item.model_id || null;
          if (!model && item.modelId && poModel && poModel.length > 0) {
            model = findNameById(poModel, item.modelId, 'model') || 
                    findNameById(poModel, item.modelId, 'modelName') || 
                    findNameById(poModel, item.modelId, 'name') || '';
          }
          
          let type = item.type || item.typeName || item.typeColor || '';
          let typeId = item.typeId || item.type_id || null;
          if (!type && item.typeId && poType && poType.length > 0) {
            type = findNameById(poType, item.typeId, 'typeColor') || 
                   findNameById(poType, item.typeId, 'type') || 
                   findNameById(poType, item.typeId, 'typeName') || 
                   findNameById(poType, item.typeId, 'name') || '';
          }
          if (!typeId && type && poType && poType.length > 0) {
            const foundType = poType.find(t => {
              const label = (t.typeColor || t.type || t.typeName || t.name || '').toLowerCase().trim();
              return label === type.toLowerCase().trim();
            });
            typeId = foundType ? (foundType.id || foundType._id) : null;
          }
          
          let price = item.price || 0;
          if (!price && item.amount && item.quantity) {
            price = item.amount / item.quantity;
          }
          
          return {
            ...item,
            id: item.id || item.itemId || `item-${index + 1}`,
            tableRowId: item.id || null,
            name: fullName,
            brand: brand,
            model: model,
            type: type,
            quantity: item.quantity || 0,
            price: price,
            category: category,
            itemId: itemId,
            brandId: brandId,
            modelId: modelId,
            typeId: typeId,
            categoryId: resolvedCategoryId,
          };
        });
        setItems(itemsWithIds);
        setIsViewOnlyFromHistory(true); // Mark as view-only mode
        setIsEditMode(false);
        setIsEditFromHistory(false);
        setHasOpenedAdd(po.items && po.items.length > 0);
        // Switch to create tab
        setActiveTab('create');
      }
    };

    window.addEventListener('viewPO', handleViewPO);
    return () => {
      window.removeEventListener('viewPO', handleViewPO);
    };
  }, [user, vendorNameOptions, siteOptions, employeeList, poItemName, poBrand, poModel, poType, categoryOptions]);

  // Auto-generate PDF when in view-only mode and all required data is available
  useEffect(() => {
    if (isViewOnlyFromHistory && !isPdfGenerated && selectedVendor && selectedSite && items.length > 0 && poData.poNumber) {
      // Construct payload for PDF generation
      const currentPoNo = poData.poNumber.replace('#', '').trim();
      const username = poData.created_by || (user && user.username) || '';
      const clientIdForPayload = selectedSite?.id || poData.originalClientId || null;
      const siteInchargeIdForPayload = selectedIncharge?.id || poData.originalSiteInchargeId || null;
      const mobileForPayload = selectedIncharge?.mobileNumber || 
        selectedIncharge?.mobile_number || 
        selectedIncharge?.contact ||
        poData.contact ||
        poData.originalSiteInchargeMobileNumber ||
        "";

      const payload = {
        vendor_id: selectedVendor.id,
        client_id: clientIdForPayload,
        date: poData.date,
        site_incharge_id: siteInchargeIdForPayload,
        site_incharge_mobile_number: mobileForPayload,
        eno: currentPoNo,
        created_by: username,
        purchaseTable: items.map(item => {
          const nameParts = item.name ? item.name.split(',') : [];
          const itemNameOnly = nameParts[0] ? nameParts[0].trim() : '';
          const categoryName = item.category || (nameParts[1] ? nameParts[1].trim() : '');
          
          return {
            item_id: item.itemId || null,
            category_id: item.categoryId || null,
            model_id: item.modelId || null,
            brand_id: item.brandId || null,
            type_id: item.typeId || null,
            quantity: item.quantity,
            amount: item.amount || (item.quantity * item.price) || 0,
          };
        })
      };
      
      // Generate PDF without saving to API or auto-downloading (view-only mode)
      generatePDF(payload, true);
    }
  }, [isViewOnlyFromHistory, isPdfGenerated, selectedVendor, selectedSite, selectedIncharge, items, poData, user]);

  // Save activeTab to localStorage whenever it changes
  useEffect(() => {
    if (activeTab) {
      localStorage.setItem('activeTab', activeTab);
    }
  }, [activeTab]);

  // Clear editingPO from localStorage on mount to ensure fresh start on page reload
  useEffect(() => {
    // Clear any editingPO from localStorage on page reload to start fresh
    localStorage.removeItem('editingPO');
    
    // Reset all state to ensure clean start on page reload
        setPoData({
      poNumber: '',
      date: formatDate(getTodayDate()),
      vendorName: '',
      projectName: '',
      projectIncharge: '',
      contact: '',
      created_by: (user && user.username) || '',
    });
    setSelectedVendor(null);
    setSelectedSite(null);
    setSelectedIncharge(null);
    setItems([]);
    setHasOpenedAdd(false);
    setIsEditMode(false);
    setIsEditFromHistory(false);
    setIsViewOnlyFromHistory(false);
        setIsPdfGenerated(false);
        setPdfBlob(null);
    setEditingItem(null);
    setExpandedItemId(null);
    setSwipeStates({});
    previousVendorId.current = null; // Reset previous vendor ID tracking
  }, []);

  // Get available items function - returns the actual API data structure
  // Uses the nested otherPOEntityList from the API instead of generating combinations
  const getAvailableItems = useCallback(() => {
    // Return the actual API data structure with nested otherPOEntityList
    // This contains the real relationships between itemName, brand, model, and type
    if (poItemName && poItemName.length > 0) {
      return {
        items: poItemName, // Array of items with otherPOEntityList
        useNestedStructure: true
      };
    }
    
    // Fallback to old format if API data not available
    const extractedItemNames = poItemName.map(item => item.itemName || item.name || '').filter(name => name !== '');
    const extractedBrands = poBrand.map(item => item.brand || item.name || '').filter(brand => brand !== '');
    const extractedModels = poModel.map(item => item.model || item.name || '').filter(model => model !== '');
    const extractedTypes = poType.map(item => item.typeColor || item.type || item.name || '').filter(type => type !== '');
    const category = categoryOptions.length > 0 ? categoryOptions[0].label : '';

    const fallbackItemNames = extractedItemNames.length > 0 ? extractedItemNames : JSON.parse(localStorage.getItem('itemNameOptions') || '[]');
    const fallbackBrands = extractedBrands.length > 0 ? extractedBrands : JSON.parse(localStorage.getItem('brandOptions') || '[]');
    const fallbackModels = extractedModels.length > 0 ? extractedModels : JSON.parse(localStorage.getItem('modelOptions') || '[]');
    const fallbackTypes = extractedTypes.length > 0 ? extractedTypes : JSON.parse(localStorage.getItem('typeOptions') || '[]');

    return {
      itemNames: fallbackItemNames,
      brands: fallbackBrands,
      models: fallbackModels,
      types: fallbackTypes,
      category: category,
      useNestedStructure: false
    };
  }, [poItemName, poBrand, poModel, poType, categoryOptions]);

  // Fetch vendor names from API
  useEffect(() => {
    fetchVendorNames();
  }, []);

  const fetchVendorNames = async () => {
    try {
      const response = await fetch('https://backendaab.in/aabuilderDash/api/vendor_Names/getAll');
      if (response.ok) {
        const data = await response.json();
        const formattedData = data.map(item => ({
          value: item.vendorName,
          label: item.vendorName,
          type: "Vendor",
          id: item.id,
        }));
        setVendorNameOptions(formattedData);
      } else {
        console.log('Error fetching vendor names.');
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  // Extract vendor names as strings for the dropdown - convert to state for creatable functionality
  const [vendorOptions, setVendorOptions] = useState([]);
  useEffect(() => {
    setVendorOptions(vendorNameOptions.map(option => option.value));
  }, [vendorNameOptions]);

  // Fetch project names (sites) from API
  useEffect(() => {
    const fetchSites = async () => {
      try {
        const response = await fetch("https://backendaab.in/aabuilderDash/api/project_Names/getAll", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          }
        });
        if (!response.ok) {
          throw new Error("Network response was not ok: " + response.statusText);
        }
        const data = await response.json();
        const formattedData = data.map(item => ({
          value: item.siteName,
          label: item.siteName,
          sNo: item.siteNo,
          id: item.id,
        }));
        setSiteOptions(formattedData);
      } catch (error) {
        console.error("Fetch error: ", error);
      }
    };
    fetchSites();
  }, []);

  // Extract project names as strings for the dropdown - convert to state for creatable functionality
  const [projectOptions, setProjectOptions] = useState([]);
  useEffect(() => {
    setProjectOptions(siteOptions.map(option => option.value));
  }, [siteOptions]);

  // Fetch employee list from API
  useEffect(() => {
    const fetchEmployeeList = async () => {
      try {
        const response = await fetch('https://backendaab.in/aabuildersDash/api/employee_details/getAll');
        if (response.ok) {
          const data = await response.json();
          setEmployeeList(data);
        }
      } catch (error) {
        console.error('Error:', error);
      }
    };
    fetchEmployeeList();
  }, []);

  // Extract employee names as strings for the dropdown - convert to state for creatable functionality
  const [inchargeOptions, setInchargeOptions] = useState([]);
  useEffect(() => {
    const extracted = employeeList.map(employee => {
      return employee.employeeName || employee.name || employee.fullName || employee.employee_name || '';
    }).filter(name => name !== '');
    setInchargeOptions(extracted);
  }, [employeeList]);

  // Create siteInchargeOptions with IDs for lookup in PDF
  const siteInchargeOptions = employeeList.map(emp => ({
    id: emp.id,
    label: emp.employeeName || emp.name || emp.fullName || emp.employee_name || ''
  }));

  // Fetch PO item names from API
  useEffect(() => {
    const fetchPoItemName = async () => {
      try {
        const response = await fetch('https://backendaab.in/aabuildersDash/api/po_itemNames/getAll');
        if (response.ok) {
          const data = await response.json();
          setPoItemName(data);
          console.log(data);
        }
      } catch (error) {
        console.error('Error fetching PO item names:', error);
      }
    };
    fetchPoItemName();
  }, []);

  // Fetch PO model from API
  useEffect(() => {
    const fetchPoModel = async () => {
      try {
        const response = await fetch('https://backendaab.in/aabuildersDash/api/po_model/getAll');
        if (response.ok) {
          const data = await response.json();
          setPoModel(data);
        }
      } catch (error) {
        console.error('Error fetching PO models:', error);
      }
    };
    fetchPoModel();
  }, []);

  // Fetch PO brand from API
  useEffect(() => {
    const fetchPoBrand = async () => {
      try {
        const response = await fetch('https://backendaab.in/aabuildersDash/api/po_brand/getAll');
        if (response.ok) {
          const data = await response.json();
          setPoBrand(data);
        }
      } catch (error) {
        console.error('Error fetching PO brands:', error);
      }
    };
    fetchPoBrand();
  }, []);

  // Fetch PO type from API
  useEffect(() => {
    const fetchPoType = async () => {
      try {
        const response = await fetch('https://backendaab.in/aabuildersDash/api/po_type/getAll');
        if (response.ok) {
          const data = await response.json();
          setPoType(data);
        }
      } catch (error) {
        console.error('Error fetching PO types:', error);
      }
    };
    fetchPoType();
  }, []);

  // Fetch PO categories (id + label)
  useEffect(() => {
    const fetchPoCategory = async () => {
      try {
        const response = await fetch('https://backendaab.in/aabuildersDash/api/po_category/getAll');
        if (response.ok) {
          const data = await response.json();
          const options = (data || []).map(item => ({
            value: item.category || item.categoryName || item.name || '',
            label: item.category || item.categoryName || item.name || '',
            id: item.id || item._id || null,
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

  // Helper function to extract numeric value from eno
  const getNumericEno = (order) => {
    const eno = order.eno || order.ENO || order.poNumber || order.po_number || '';
    if (typeof eno === 'number') {
      return eno;
    }
    const str = String(eno);
    // Extract numeric part (remove #, spaces, etc.)
    const match = str.match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  };

  // Fetch next PO number for vendor
  const fetchNextPoNumberForVendor = async (vendorId) => {
    if (!vendorId) {
      return 1;
    }
    try {
      const response = await fetch('https://backendaab.in/aabuildersDash/api/purchase_orders/getAll');
      if (!response.ok) {
        throw new Error('Failed to fetch purchase orders');
      }
      const data = await response.json();
      const normalizedVendorId = String(vendorId);
      const vendorOrders = data.filter(order => String(order.vendor_id ?? order.vendorId) === normalizedVendorId);
      if (!vendorOrders.length) {
        return 1;
      }
      const latestEno = vendorOrders.reduce((maxValue, order) => {
        const currentEno = getNumericEno(order);
        return currentEno > maxValue ? currentEno : maxValue;
      }, 0);
      return latestEno + 1;
    } catch (error) {
      console.error('Failed to fetch last PO number:', error);
      return 1;
    }
  };

  // Handlers for adding new options
  const handleAddNewVendor = (newVendor) => {
    if (!vendorOptions.includes(newVendor)) {
      setVendorOptions([...vendorOptions, newVendor]);
    }
  };

  const handleAddNewProject = (newProject) => {
    if (!projectOptions.includes(newProject)) {
      setProjectOptions([...projectOptions, newProject]);
    }
  };

  const handleAddNewIncharge = (newIncharge) => {
    if (!inchargeOptions.includes(newIncharge)) {
      setInchargeOptions([...inchargeOptions, newIncharge]);
    }
  };

  // Search functionality (legacy - may not be used anymore)
  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      const data = getAvailableItems();
      const query = searchQuery.toLowerCase().trim();
      
      // Handle nested structure from API
      let availableItems = [];
      if (data.useNestedStructure && data.items && Array.isArray(data.items)) {
        // Use nested structure from API
        for (const item of data.items) {
          const itemName = item.itemName || '';
          const category = item.category || '';
          const otherPOEntityList = item.otherPOEntityList || [];

          const itemNameLower = itemName.toLowerCase();
          const itemNameMatches = itemNameLower.includes(query);

          for (const entity of otherPOEntityList) {
            const brand = entity.brandName || '';
            const model = entity.modelName || '';
            const type = entity.typeColor || '';

            const brandLower = brand.toLowerCase();
            const modelLower = model.toLowerCase();
            const typeLower = type.toLowerCase();

            if (itemNameMatches || brandLower.includes(query) || 
                modelLower.includes(query) || typeLower.includes(query)) {
              availableItems.push({
                itemName,
                brand,
                model,
                type,
                category
              });
            }
          }
        }
      } else if (Array.isArray(data)) {
        availableItems = data;
      } else {
        // Fallback: generate combinations on-demand for search
        const MAX_RESULTS = 50;
        let count = 0;
        const itemNames = data.itemNames || [];
        const brands = data.brands || [];
        const models = data.models || [];
        const types = data.types || [];
        const category = data.category || '';

        for (const itemName of itemNames) {
          if (count >= MAX_RESULTS) break;
          for (const brand of brands) {
            if (count >= MAX_RESULTS) break;
            for (const model of models) {
              if (count >= MAX_RESULTS) break;
              for (const type of types) {
                if (count >= MAX_RESULTS) break;
                
                const itemNameLower = itemName.toLowerCase();
                const brandLower = brand.toLowerCase();
                const modelLower = model.toLowerCase();
                const typeLower = type.toLowerCase();

                if (itemNameLower.includes(query) || brandLower.includes(query) || 
                    modelLower.includes(query) || typeLower.includes(query)) {
                  availableItems.push({
                    itemName,
                    brand,
                    model,
                    type,
                    category
                  });
                  count++;
                }
              }
            }
          }
        }
      }
      
      // First, filter items that match the search query and identify which field matches
      // Each item should only appear once, with matchType based on priority: brand > model > type > itemName
      const filtered = availableItems.map(item => {
        let matchType = null;
        
        // Check fields in priority order - first match wins
        if (item.brand.toLowerCase().includes(query)) {
          matchType = 'brand';
        } else if (item.model.toLowerCase().includes(query)) {
          matchType = 'model';
        } else if (item.type.toLowerCase().includes(query)) {
          matchType = 'type';
        } else if (item.itemName.toLowerCase().includes(query)) {
          matchType = 'itemName';
        }
        
        return matchType ? { ...item, matchType } : null;
      }).filter(item => item !== null);

      // Group by match type
      const itemNameMatches = [];
      const brandMatches = [];
      const modelMatches = [];
      const typeMatches = [];
      
      filtered.forEach(item => {
        if (item.matchType === 'brand') {
          brandMatches.push(item);
        } else if (item.matchType === 'model') {
          modelMatches.push(item);
        } else if (item.matchType === 'type') {
          typeMatches.push(item);
        } else if (item.matchType === 'itemName') {
          itemNameMatches.push(item);
        }
      });

      // Prioritize: whichever field has matches comes first
      // This way, if user searches "White" (model), model matches come first
      // If user searches "Kundan" (brand), brand matches come first
      let sorted = [];
      if (brandMatches.length > 0) {
        sorted = [...brandMatches, ...modelMatches, ...typeMatches, ...itemNameMatches];
      } else if (modelMatches.length > 0) {
        sorted = [...modelMatches, ...typeMatches, ...itemNameMatches, ...brandMatches];
      } else if (typeMatches.length > 0) {
        sorted = [...typeMatches, ...itemNameMatches, ...brandMatches, ...modelMatches];
      } else {
        sorted = [...itemNameMatches, ...brandMatches, ...modelMatches, ...typeMatches];
      }
      
      // Sort alphabetically within each match type group
      sorted = sorted.sort((a, b) => {
        if (a.matchType !== b.matchType) {
          // Keep the priority order we established above
          return 0;
        }
        return a.itemName.localeCompare(b.itemName);
      });

      // Limit to 50 results to avoid performance issues
      const results = sorted.slice(0, 50);

      setSearchResults(results);
      setShowSearchResults(true);
    } else {
      setSearchResults([]);
      setShowSearchResults(false);
    }
  }, [searchQuery]);

  // Handle search result add with quantity
  const handleSearchAdd = (item, quantity, isIncremental = false) => {
    // Create a unique key for this item combination
    const itemKey = `${item.itemName}_${item.brand}_${item.model}_${item.type}`;
    
    // Check if this exact item already exists
    const existingItemIndex = items.findIndex(existingItem => {
      const existingKey = `${existingItem.name.split(',')[0]}_${existingItem.brand}_${existingItem.model}_${existingItem.type}`;
      return existingKey === itemKey;
    });
    
    if (existingItemIndex !== -1) {
      // Update existing item quantity
      const updatedItems = [...items];
      const currentQuantity = updatedItems[existingItemIndex].quantity || 0;
      const newQuantity = isIncremental ? currentQuantity + quantity : quantity;
      
      if (newQuantity > 0) {
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity: newQuantity
        };
        setItems(updatedItems);
      } else {
        // Remove item if quantity becomes 0 or negative
        updatedItems.splice(existingItemIndex, 1);
        setItems(updatedItems);
      }
    } else if (quantity > 0) {
      // Add new item
      const newItemId = items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
      const newItem = {
        id: newItemId,
        name: `${item.itemName}, ${item.category}`,
        brand: item.brand,
        model: item.model,
        type: item.type,
        category: item.category || '', // Store category separately for easier lookup
        quantity: quantity,
        price: 40, // Default price
        // Store IDs for saving to API
        itemId: item.itemId || null,
        brandId: item.brandId || null,
        modelId: item.modelId || null,
        typeId: item.typeId || null,
        categoryId: item.categoryId || null,
      };
      setItems([...items, newItem]);
    }
    
    // Generate PO number when first item is added
    if (items.length === 0 && !poData.poNumber) {
      setPoData({ ...poData, poNumber: '#312' });
    }
    
    // Ensure items list is visible
    setHasOpenedAdd(true);
  };

  // Fetch PO number only when vendor is selected or changed (not when viewing/editing from History unless vendor changes)
  useEffect(() => {
    const fetchPoNumber = async () => {
      // Don't update PO number in view-only mode - just track the vendor ID
      if (isViewOnlyFromHistory) {
        previousVendorId.current = selectedVendor?.id || null;
        return;
      }
      
      // Check if vendor ID actually changed
      const vendorIdChanged = previousVendorId.current !== selectedVendor?.id;
      
      // Only update PO number if vendor ID actually changed
      // This prevents updating when loading PO from History (where previousVendorId is already set)
      if (selectedVendor?.id && vendorIdChanged) {
        try {
          const nextPoNo = await fetchNextPoNumberForVendor(selectedVendor.id);
          setPoData(prev => ({ ...prev, poNumber: `#${nextPoNo}` }));
          previousVendorId.current = selectedVendor.id; // Update tracked vendor ID
        } catch (error) {
          console.error('Error fetching PO number:', error);
        }
      } else if (!selectedVendor && (!isEditMode || (isEditMode && !isEditFromHistory))) {
        // Clear PO number if vendor is deselected (only in create mode, not when editing from History)
        setPoData(prev => ({ ...prev, poNumber: '' }));
        previousVendorId.current = null;
      } else if (selectedVendor?.id && !vendorIdChanged) {
        // Vendor hasn't changed, preserve current PO number - just ensure tracking is up to date
        previousVendorId.current = selectedVendor.id;
      }
    };    
    fetchPoNumber();
  }, [selectedVendor, isEditMode, isEditFromHistory, isViewOnlyFromHistory]);

  // Clear items when vendor name changes (in edit mode)
  useEffect(() => {
    // Only clear items if vendor name changed and we're in edit mode
    // and there were items previously
    if (isEditMode && previousVendorName.current !== '' && 
        previousVendorName.current !== poData.vendorName) {
      setItems([]);
    }
    // Update the previous vendor name
    previousVendorName.current = poData.vendorName;
  }, [poData.vendorName, isEditMode]);

  const handleAddItem = (itemData) => {
    // If editing an existing item, update it; otherwise add new
    if (editingItem) {
      const updatedItems = items.map(item => 
        item.id === editingItem.id
          ? {
              ...item,
              name: `${itemData.itemName}, ${itemData.category}`,
              brand: itemData.brand,
              model: itemData.model,
              type: itemData.type,
              quantity: parseInt(itemData.quantity),
              // Preserve or update IDs
              itemId: itemData.itemId || item.itemId || null,
              brandId: itemData.brandId || item.brandId || null,
              modelId: itemData.modelId || item.modelId || null,
              typeId: itemData.typeId || item.typeId || null,
              categoryId: itemData.categoryId || item.categoryId || resolveCategoryId(itemData.category) || null,
            }
          : item
      );
      setItems(updatedItems);
      setEditingItem(null);
    } else {
      const newItem = {
        id: items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1,
        name: `${itemData.itemName}, ${itemData.category}`,
        brand: itemData.brand,
        model: itemData.model,
        type: itemData.type,
        category: itemData.category || '', // Store category separately for easier lookup
        quantity: parseInt(itemData.quantity),
        price: 40, // Default price
        // Store IDs for saving to API
        itemId: itemData.itemId || null,
        brandId: itemData.brandId || null,
        modelId: itemData.modelId || null,
        typeId: itemData.typeId || null,
        categoryId: itemData.categoryId || resolveCategoryId(itemData.category) || null,
      };
      setItems([...items, newItem]);
    }
    
    // Generate PO number when first item is added
    if (items.length === 0 && !poData.poNumber) {
      setPoData({ ...poData, poNumber: '#312' });
    }
  };

  const handleDeleteItem = (itemId) => {
    setItemToDelete(itemId);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      setItems(items.filter(item => item.id !== itemToDelete));
      setItemToDelete(null);
    }
    setShowDeleteConfirm(false);
  };

  const handleDateConfirm = (date) => {
    setPoData({ ...poData, date });
    setShowDatePicker(false);
  };

  // Format date helper function
  const formatDateOnly = (dateString) => {
    if (!dateString) return '';
    // If date is in DD/MM/YYYY format, return as is
    if (dateString.includes('/')) {
      return dateString;
    }
    // Otherwise format from Date object
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Generate PO - Send to backend and generate PDF (create or update with history)
  const generatePO = async () => {
    if (!selectedVendor?.id) {
      alert("Please select a Vendor before generating a PO.");
      return;
    }
    try {
      const username = (user && user.username) || poData.created_by || '';

      // Decide PO number: generate new only for create, keep existing for edit
      let currentPoNo;
      if (isEditMode && poData.originalId) {
        // Extract numeric part from existing poNumber (e.g. "#8" -> 8)
        currentPoNo = getNumericEno({ eno: poData.poNumber || '' });
      } else {
        currentPoNo = await fetchNextPoNumberForVendor(selectedVendor.id);
        setPoData(prev => ({ ...prev, poNumber: `#${currentPoNo}` }));
      }
      
      // Preserve original client/incharge values when user hasn't changed them
      const clientIdForPayload =
        selectedSite?.id ??
        poData.originalClientId ??
        null;

      const siteInchargeIdForPayload =
        selectedIncharge?.id ??
        poData.originalSiteInchargeId ??
        null;

      const mobileForPayload =
        selectedIncharge?.mobileNumber ||
        poData.contact ||
        poData.originalSiteInchargeMobileNumber ||
        "";

      const payload = {
        vendor_id: selectedVendor.id,
        client_id: clientIdForPayload,
        date: poData.date,
        site_incharge_id: siteInchargeIdForPayload,
        site_incharge_mobile_number: mobileForPayload,
        eno: currentPoNo,
        created_by: username,
        purchaseTable: items.map(item => {
          // Extract item name and category from "ItemName, Category" format
          const nameParts = item.name ? item.name.split(',') : [];
          const itemNameOnly = nameParts[0] ? nameParts[0].trim() : '';          
          // Get category from item.category field or parse from name
          const categoryName = item.category || (nameParts[1] ? nameParts[1].trim() : '');          
          // Look up IDs from names if not already stored
          let itemId = item.itemId;
          let brandId = item.brandId;
          let modelId = item.modelId;
          let typeId = item.typeId;
          let categoryId = item.categoryId;          
          // Look up itemId from itemName if not available
          if (!itemId && itemNameOnly && poItemName && poItemName.length > 0) {
            const foundItem = poItemName.find(i => 
              (i.itemName || i.name || '').toLowerCase() === itemNameOnly.toLowerCase()
            );
            itemId = foundItem ? (foundItem.id || foundItem._id) : null;
          }          
          // Look up brandId from brand name if not available
          if (!brandId && item.brand && poBrand && poBrand.length > 0) {
            const foundBrand = poBrand.find(b => 
              (b.brand || b.brandName || b.name || '').toLowerCase() === item.brand.toLowerCase()
            );
            brandId = foundBrand ? (foundBrand.id || foundBrand._id) : null;
          }          
          // Look up modelId from model name if not available
          if (!modelId && item.model && poModel && poModel.length > 0) {
            const foundModel = poModel.find(m => 
              (m.model || m.modelName || m.name || '').toLowerCase() === item.model.toLowerCase()
            );
            modelId = foundModel ? (foundModel.id || foundModel._id) : null;
          }          
          // Look up typeId from type name if not available
          if (!typeId && item.type && poType && poType.length > 0) {
            const foundType = poType.find(t => 
              (t.typeColor || t.type || t.typeName || t.name || '').toLowerCase() === item.type.toLowerCase()
            );
            typeId = foundType ? (foundType.id || foundType._id) : null;
          }          
          // Look up categoryId from category name if not available
          if (!categoryId && categoryName && categoryOptions && categoryOptions.length > 0) {
            categoryId = resolveCategoryId(categoryName);
          }          
          return {
            // Include existing row id when editing so backend can diff changes
            id: (isEditMode && poData.originalId) ? (item.tableRowId || null) : null,
            item_id: itemId || null,
            category_id: categoryId || null,
            model_id: modelId || null,
            brand_id: brandId || null,
            type_id: typeId || null,
            quantity: item.quantity,
            amount: item.amount || (item.quantity * item.price) || 0,
          };
        })
      };
      console.log("Sending data to API:", payload);
      // Choose endpoint and method: create vs edit_with_history
      const isEditingExistingPo = isEditMode && poData.originalId;
      const baseUrl = "https://backendaab.in/aabuildersDash/api/purchase_orders";
      const url = isEditingExistingPo
        ? `${baseUrl}/edit_with_history/${poData.originalId}?changedBy=${encodeURIComponent(username)}`
        : `${baseUrl}/save`;
      const response = await fetch(url, {
        method: isEditingExistingPo ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });      
      if (response.ok) {
        const result = await response.json();
        console.log("Response from API:", result);
        generatePDF(payload);
        // Clear selected category after PO is generated
        setSelectedCategory('');
        alert(isEditingExistingPo ? "Purchase Order Updated!" : "Purchase Order Generated!");
      } else {
        const error = await response.text();
        console.error("Error:", error);
        alert("Failed to save Purchase Order");
      }
    } catch (error) {
      console.error("Network error:", error);
      alert("Server not responding");
    }
  };
  // Generate PDF function - Using payload data
  const generatePDF = (payload, skipSaveAndDownload = false) => {
    const doc = new jsPDF();    
    // Helper function to find name by ID
    const findNameById = (options, id, key) => {
      if (!id || !options || !Array.isArray(options)) return '';
      const match = options.find(opt => opt.id == id);
      if (!match) return '';
      return match[key] || match.label || match.name || '';
    };    
    // Get names from IDs
    const vendorName = findNameById(vendorNameOptions, payload.vendor_id, "label");
    const clientName = findNameById(siteOptions, payload.client_id, "label");
    const siteInchargeName = findNameById(siteInchargeOptions, payload.site_incharge_id, "label");    
    // Draw header box
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.rect(10, 10, 190, 41.8);    
    // PURCHASE ORDER - left aligned
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("PURCHASE ORDER", 12, 22);
    doc.text(`PO No :`, 12, 28);    
    // AA BUILDERS - centered at top
    doc.setFontSize(16);
    doc.text("AA BUILDERS", 105, 17, { align: "center" });    
    // Address and PO Number
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("181 Madurai Road, Srivilliputtur - 626 125", 105, 28, { align: "center" });
    doc.text(`# ${payload.eno}`, 35, 28);    
    // Horizontal line
    doc.line(10, 30, 200, 30);    
    // VENDOR label and value
    doc.setFont("helvetica", "bold");
    doc.text(`VENDOR:`, 12, 37);
    doc.setFont("helvetica", "normal");
    doc.text(vendorName || "", 35, 37);    
    // DATE label and value
    doc.setFont("helvetica", "bold");
    doc.text(`DATE:`, 12, 43);
    doc.setFont("helvetica", "normal");
    doc.text(formatDateOnly(payload.date) || "", 35, 43);    
    // SITE NAME label and value
    doc.setFont("helvetica", "bold");
    doc.text("SITE NAME:", 107, 37);
    doc.setFont("helvetica", "normal");
    doc.text(clientName || "", 130, 37);    
    // Site Incharge label and value
    doc.setFont("helvetica", "bold");
    doc.text("Site Incharge:", 104, 43);
    doc.setFont("helvetica", "normal");
    doc.text(siteInchargeName || "", 130, 43);    
    // Mobile number below Site Incharge
    const mobileNumber = payload.site_incharge_mobile_number || poData.contact || (selectedIncharge && (selectedIncharge.mobileNumber || selectedIncharge.mobile_number || selectedIncharge.contact));
    if (mobileNumber) {
      doc.setFont("helvetica", "bold");
      doc.text("Phone:", 115, 49);
      doc.setFont("helvetica", "normal");
      doc.text(mobileNumber, 130, 49);
    }    
    // Prepare table body from payload.purchaseTable
    // Use items state directly for now since items don't have IDs yet
    const purchaseTableData = (payload.purchaseTable && payload.purchaseTable.length > 0 && payload.purchaseTable.some(item => item.item_id)) 
      ? payload.purchaseTable 
      : items.map(item => {
          const nameParts = item.name ? item.name.split(',') : [];
          return {
            item_id: item.itemId || null,
            category_id: item.categoryId || null,
            model_id: item.modelId || null,
            brand_id: item.brandId || null,
            type_id: item.typeId || null,
            quantity: item.quantity || 0,
            amount: item.amount || (item.quantity * item.price) || 0,
            // Store original data for fallback
            _itemName: nameParts[0] || '',
            _category: nameParts[1] ? nameParts[1].trim() : '',
            _model: item.model || '',
            _brand: item.brand || '',
            _type: item.type || ''
          };
        });    
    const tableBody = purchaseTableData.map((item, index) => {
      // Try to find by ID first, fallback to stored names
      let itemName = '';
      let category = '';
      let model = '';
      let brand = '';
      let type = '';      
      if (item.item_id) {
        itemName = findNameById(poItemName, item.item_id, "itemName") || findNameById(poItemName, item.item_id, "name") || '';
      }
      if (!itemName && item._itemName) {
        itemName = item._itemName;
      }      
      if (item.category_id) {
        category = findNameById(categoryOptions, item.category_id, "label") || '';
      }
      if (!category && item._category) {
        category = item._category;
      }      
      if (item.model_id) {
        model = findNameById(poModel, item.model_id, "model") || findNameById(poModel, item.model_id, "name") || '';
      }
      if (!model && item._model) {
        model = item._model;
      }      
      if (item.brand_id) {
        brand = findNameById(poBrand, item.brand_id, "brand") || findNameById(poBrand, item.brand_id, "name") || '';
      }
      if (!brand && item._brand) {
        brand = item._brand;
      }      
      if (item.type_id) {
        type = findNameById(poType, item.type_id, "typeColor") || findNameById(poType, item.type_id, "name") || '';
      }
      if (!type && item._type) {
        type = item._type;
      }      
      return [
        index + 1,
        itemName,
        category,
        model,
        brand,
        type,
        item.quantity || "",
        item.amount || ""
      ];
    });    
    // Fill remaining rows to make 24 rows total
    while (tableBody.length < 24) {
      tableBody.push(["", "", "", "", "", "", "", ""]);
    }    
    // Calculate totals
    const totalQty = purchaseTableData.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const totalAmount = purchaseTableData.reduce((sum, item) => sum + Number(item.amount || 0), 0);    
    // Add TOTAL row
    tableBody.push([
      "", "", "", "", "",
      { content: `TOTAL`, styles: { fontStyle: "bold", halign: "center" } },
      { content: `${totalQty}`, styles: { fontStyle: "bold", halign: "center" } },
      { content: `${totalAmount}`, styles: { fontStyle: "bold", halign: "center" } }
    ]);    
    // Generate table using autoTable
    autoTable(doc, {
      startY: 52,
      margin: { left: 10, right: 10 },
      tableWidth: 190,
      head: [["SNO", "ITEM NAME", "CATEGORY", "MODEL", "BRAND", "TYPE", "QTY", "PRICE"]],
      body: tableBody,
      theme: 'grid',
      styles: {
        fontSize: 10,
        cellPadding: 2,
        textColor: 0,
        lineColor: [100, 100, 100],
        lineWidth: 0.2,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: 0,
        fontStyle: "bold",
      },
      columnStyles: {
        0: { cellWidth: 12 },
        1: { cellWidth: 50 },
        2: { cellWidth: 30 },
        3: { cellWidth: 28 },
        4: { cellWidth: 20 },
        5: { cellWidth: 20 },
        6: { cellWidth: 13 },
        7: { cellWidth: 17 }
      },
      didDrawPage: function () {
        const pageHeight = doc.internal.pageSize.height;
        const pageWidth = doc.internal.pageSize.width;
        doc.setFontSize(5);
        doc.text(`Created By: ${payload.created_by || ''}`, 14, pageHeight - 10);
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        let hours = now.getHours();
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        const formattedDateTime = `${day}/${month}/${year} ${hours}:${minutes} ${ampm}`;
        doc.text(`Date: ${formattedDateTime}`, pageWidth - 60, pageHeight - 10);
      }
    });    
    // Generate PDF blob (don't download yet)
    const pdfBlob = doc.output('blob');
    setPdfBlob(pdfBlob);
    setIsPdfGenerated(true);    
    // Save purchase order to history (skip in view-only mode)
    if (!skipSaveAndDownload) {
      savePurchaseOrderToHistory(pdfBlob);    
      // Download PDF automatically
      const clientNameForFilename = clientName.replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '');
      doc.save(`# ${payload.eno} - ${formatDateOnly(payload.date).replace(/\//g, '-')}-${clientNameForFilename}.pdf`);
    } 
  };
  // Save purchase order to localStorage for history
  const savePurchaseOrderToHistory = (pdfBlob) => {
    try {
      // Set created_by from user if available
      const createdBy = poData.created_by || (user && user.username) || '';      
      const poToSave = {
        id: isEditMode && poData.originalId ? poData.originalId : Date.now().toString(), // Preserve ID if editing
        poNumber: poData.poNumber,
        date: poData.date,
        vendorName: poData.vendorName,
        projectName: poData.projectName,
        projectIncharge: poData.projectIncharge,
        contact: poData.contact,
        created_by: createdBy,
        items: items.map(item => ({
          name: item.name,
          brand: item.brand,
          model: item.model,
          type: item.type,
          quantity: item.quantity,
          price: item.price,
          amount: item.amount || (item.quantity * item.price)
        })),
        paymentStatus: poData.paymentStatus || 'Unpaid', // Default to Unpaid
        createdAt: isEditMode && poData.originalCreatedAt ? poData.originalCreatedAt : new Date().toISOString(), // Preserve original date if editing
        pdfBlob: null // Don't store blob in localStorage (too large), store reference only
      };
      // Get existing purchase orders
      const existingPOs = localStorage.getItem('purchaseOrders');
      const poList = existingPOs ? JSON.parse(existingPOs) : [];
      if (isEditMode && poData.originalId) {
        // Update existing PO
        const index = poList.findIndex(po => po.id === poData.originalId);
        if (index !== -1) {
          poList[index] = poToSave;
        } else {
          poList.push(poToSave);
        }
      } else {
        // Add new PO
        poList.push(poToSave);
      }
      // Save back to localStorage
      localStorage.setItem('purchaseOrders', JSON.stringify(poList));
      // Dispatch event to notify History component
      window.dispatchEvent(new CustomEvent('poUpdated'));
      // Clear edit mode after saving
      setIsEditMode(false);
      setIsEditFromHistory(false);
      setPoData(prev => {
        const { originalId, originalCreatedAt, ...rest } = prev;
        return rest;
      });
    } catch (error) {
      console.error('Error saving purchase order to history:', error);
    }
  };
  // Download PDF function
  const downloadPDF = () => {
    if (pdfBlob) {
      // Use the same filename format as generatePDF
      const dateForFilename = formatDateOnly(poData.date).replace(/\//g, '_');
      const poNumber = poData.poNumber.replace('#', '').trim();
      const projectForFilename = poData.projectName.replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '');
      const filename = `# ${poNumber} - ${dateForFilename}-${projectForFilename}.pdf`;
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };
  // Reset to new PO - Clear all data and go back to main page
  const handleNewPO = () => {
    setPoData({
      poNumber: '',
      date: formatDate(getTodayDate()),
      vendorName: '',
      projectName: '',
      projectIncharge: '',
      contact: '',
      created_by: poData.created_by || (user && user.username) || '',
    });
    setSelectedVendor(null);
    setSelectedSite(null);
    setSelectedIncharge(null);
    setItems([]);
    setHasOpenedAdd(false);
    setIsEditMode(false);
    setIsEditFromHistory(false);
    setIsViewOnlyFromHistory(false);
    setIsPdfGenerated(false);
    setPdfBlob(null);
    setEditingItem(null);
    setExpandedItemId(null);
    setSwipeStates({});
    setSelectedCategory(''); // Clear category when starting new PO
    previousVendorId.current = null; // Reset previous vendor ID tracking
  };
  // Share via WhatsApp - Send PDF file directly
  const shareViaWhatsApp = () => {
    if (pdfBlob) {
      // Create a message with PO details
      const message = `Purchase Order ${poData.poNumber}\nDate: ${poData.date}\nVendor: ${poData.vendorName}\nProject: ${poData.projectName}\n\nPlease find the attached PDF.`;
      // Get filename
      const dateForFilename = formatDateOnly(poData.date).replace(/\//g, '_');
      const poNumber = poData.poNumber.replace('#', '').trim();
      const projectForFilename = poData.projectName.replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '');
      const filename = `# ${poNumber} - ${dateForFilename}-${projectForFilename}.pdf`;
      // Create File object from blob
      const file = new File([pdfBlob], filename, { type: 'application/pdf' });
      // Try to use native share API with file (works on mobile and some desktop browsers)
      if (navigator.share && navigator.canShare) {
        const shareData = {
          files: [file],
          title: `Purchase Order ${poData.poNumber}`,
          text: message
        };
        // Check if we can share files
        if (navigator.canShare(shareData)) {
          // Use native share - user can select WhatsApp from the share options
          navigator.share(shareData)
            .then(() => {
              console.log('PDF shared successfully');
            })
            .catch((error) => {
              console.error('Error sharing PDF:', error);
              // Fallback: open WhatsApp Web with message
              const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message + '\n\nNote: Please download and attach the PDF manually.')}`;
              window.open(whatsappUrl, '_blank');
            });
          return;
        }
      }
      // Fallback for browsers that don't support file sharing
      // Download file and open WhatsApp Web
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      // Open WhatsApp Web with message
      setTimeout(() => {
        const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message + '\n\nNote: The PDF has been downloaded. Please attach it manually.')}`;
        window.open(whatsappUrl, '_blank');
      }, 500);
    }
  };
  return (
    <div className="relative w-full min-h-screen bg-white max-w-[360px] mx-auto pb-[80px]" style={{ fontFamily: "'Manrope', sans-serif" }}>
      {/* Header - Fixed */}
      <Header user={user} onLogout={onLogout} />
      {/* Tabs - Fixed */}
      <Tabs activeTab={activeTab} onTabChange={setActiveTab} />
      {/* Content Area - Add padding to account for fixed Header and Tabs */}
      <div className="pt-[85px]">
      {/* History Tab Content */}
      {activeTab === 'history' && <History />}
      {/* Input Data Tab Content */}
      {activeTab === 'input' && <InputData />}
      {/* Summary Tab Content */}
      {activeTab === 'summary' && <Summary />}
      {/* Create PO Tab Content */}
      {activeTab === 'create' && (
        <div className="flex flex-col h-[calc(100vh-85px-80px)] overflow-hidden">
          {/* PO Number and Date Row - Only show date when not in empty state */}
      {!isEmptyState && (
        <div className="flex-shrink-0 px-4 pt-2 pb-1 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {poData.poNumber && (
                <p className="text-[12px] font-medium text-black leading-normal">{poData.poNumber}</p>
              )}
              <button
                type="button"
                onClick={() => setShowDatePicker(true)}
                className="text-[12px] font-medium text-[#616161] leading-normal underline-offset-2 hover:underline"
              >
                {poData.date}
              </button>
            </div>
            <div className="flex items-center gap-4">
              {isPdfGenerated ? (
                <>
                  <button
                    type="button"
                    onClick={downloadPDF}
                    className="text-[13px] font-medium text-black leading-normal"
                  >
                    Download
                  </button>
                  
                </>
              ) : !isViewOnlyFromHistory ? (
                <button
                  type="button"
                  onClick={generatePO}
                  className="text-[13px] font-medium text-[#777777] leading-normal"
                >
                  {isEditFromHistory ? 'Update PO' : 'Generate PO'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={async () => {
                  setIsEditMode(true);
                  // Preserve isEditFromHistory flag - don't clear it if already editing from History
                  // Only clear if we're not already editing from History (editing from Create PO page)
                  if (!isEditFromHistory) {
                    setIsEditFromHistory(false);
                    // Update PO number automatically when clicking edit after generating PO
                    if (selectedVendor?.id) {
                      try {
                        const nextPoNo = await fetchNextPoNumberForVendor(selectedVendor.id);
                        setPoData(prev => ({ ...prev, poNumber: `#${nextPoNo}` }));
                        previousVendorId.current = selectedVendor.id; // Update tracked vendor ID
                      } catch (error) {
                        console.error('Error fetching PO number:', error);
                      }
                    }
                  }
                  setIsViewOnlyFromHistory(false); // Clear view-only mode when editing
                  setHasOpenedAdd(false);
                  setIsPdfGenerated(false);
                  setPdfBlob(null);
                }}
                className="flex items-center font-semibold justify-center"
              >
                <img src={editIcon} alt="Edit" className="w-[15px] h-[15px]" />
              </button>
              
            </div>
          </div>
        </div>
      )}
      {/* Input Fields - visible while you are selecting the three fields (before first + click) */}
      {!showAddItems && !hasOpenedAdd && (
        <div className="flex-shrink-0 px-4 pt-4">
        {/* Date and PO Number in empty state (matches design) */}
        {isEmptyState && (
          <div className="mb-4 border-b border-gray-200 pb-2">
            <div className="flex items-center gap-2">
              {poData.poNumber && (
                <p className="text-[12px] font-medium text-black leading-normal">{poData.poNumber}</p>
              )}
              <button
                type="button"
                onClick={() => setShowDatePicker(true)}
                className="text-[12px] font-medium text-[#616161] leading-normal underline-offset-2 hover:underline"
              >
                {poData.date}
              </button>
            </div>
          </div>
        )}
        {/* Vendor Name Field */}
        <div className="mb-4 relative">
          <p className="text-[12px] font-semibold text-black leading-normal mb-1">
            Vendor Name<span className="text-[#eb2f8e]">*</span>
          </p>
          <div className="relative">
            <div
              onClick={() => {
                // Prevent editing vendor name when editing from History page
                if (!isEditFromHistory) {
                  setShowVendorModal(true);
                }
              }}
              className={`w-[328px] h-[32px] border border-[rgba(0,0,0,0.16)] rounded-[8px] pl-3 pr-4 text-[12px] font-medium flex items-center ${
                isEditFromHistory ? 'bg-gray-100 cursor-not-allowed' : 'bg-white cursor-pointer'
              }`}
              style={{ 
                paddingRight: poData.vendorName ? '40px' : '12px',
                boxSizing: 'border-box',
                color: poData.vendorName ? '#000' : '#9E9E9E'
              }}
            >
              {poData.vendorName || 'Select Name'}
            </div>
            {/* Hide clear button when editing from History */}
            {poData.vendorName && !isEditFromHistory && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedVendor(null);
                  setPoData({ ...poData, vendorName: '', poNumber: '' });
                  previousVendorId.current = null; // Reset previous vendor ID tracking
                }}
                className="absolute right-8 top-1/2 transform -translate-y-1/2 w-5 h-5 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                style={{ right: '32px' }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 3L3 9M3 3L9 9" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
        </div>
        {/* Project Name Field */}
        <div className="mb-4 relative">
          <p className="text-[12px] font-semibold text-black leading-normal mb-1">
            Project Name<span className="text-[#eb2f8e]">*</span>
          </p>
          <div className="relative">
            <div
              onClick={() => setShowProjectModal(true)}
              className="w-[328px] h-[32px] border border-[rgba(0,0,0,0.16)] rounded-[8px] pl-3 pr-4 text-[12px] font-medium bg-white flex items-center cursor-pointer"
              style={{ 
                paddingRight: poData.projectName ? '40px' : '12px',
                boxSizing: 'border-box',
                color: poData.projectName ? '#000' : '#9E9E9E'
              }}
            >
              {poData.projectName || 'Select Name'}
            </div>
            {poData.projectName && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPoData({ ...poData, projectName: '' });
                }}
                className="absolute right-8 top-1/2 transform -translate-y-1/2 w-5 h-5 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                style={{ right: '32px' }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 3L3 9M3 3L9 9" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
        </div>
        {/* Project Incharge Field */}
        <div className="mb-4 relative">
          <p className="text-[12px] font-semibold text-black leading-normal mb-1">
            Project Incharge<span className="text-[#eb2f8e]">*</span>
          </p>
          <div className="relative">
            <div
              onClick={() => setShowInchargeModal(true)}
              className="w-[328px] h-[32px] border border-[rgba(0,0,0,0.16)] rounded-[8px] pl-3 pr-4 text-[12px] font-medium bg-white flex items-center cursor-pointer"
              style={{ 
                paddingRight: poData.projectIncharge ? '40px' : '12px',
                boxSizing: 'border-box',
                color: poData.projectIncharge ? '#000' : '#9E9E9E'
              }}
            >
              {poData.projectIncharge || 'Select Name'}
            </div>
            {poData.projectIncharge && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPoData({ ...poData, projectIncharge: '' });
                }}
                className="absolute right-8 top-1/2 transform -translate-y-1/2 w-5 h-5 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                style={{ right: '32px' }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 3L3 9M3 3L9 9" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
      )}
      {/* Summary details card - show after first + click (both under popup and after closing it) */}
      {hasOpenedAdd && !isEmptyState && (poData.vendorName || poData.projectName || poData.projectIncharge) && (
        <div className="flex-shrink-0 mx-2 mb-1 p-2 bg-white border border-[#aaaaaa] rounded-[8px]">
          <div className="flex flex-col gap-2 px-2">
            {poData.vendorName && (
              <div className="flex items-start">
                <p className="text-[12px] font-medium text-[#3f3f3f] leading-normal w-[111px]">Vendor Name</p>
                <p className="text-[12px] font-medium text-black leading-normal mx-1">:</p>
                <p className="text-[12px] font-medium text-[#a6a6a6] leading-normal flex-1">{poData.vendorName}</p>
              </div>
            )}
            {poData.projectName && (
              <div className="flex items-start">
                <p className="text-[12px] font-medium text-[#3f3f3f] leading-normal w-[111px]">Project Name</p>
                <p className="text-[12px] font-medium text-black leading-normal mx-1">:</p>
                <p className="text-[12px] font-medium text-[#a6a6a6] leading-normal flex-1">{poData.projectName}</p>
              </div>
            )}
            {poData.projectIncharge && (
              <div className="flex items-start">
                <p className="text-[12px] font-medium text-[#3f3f3f] leading-normal w-[111px]">Project Incharge</p>
                <p className="text-[12px] font-medium text-black leading-normal mx-1">:</p>
                <p className="text-[12px] font-medium text-[#a6a6a6] leading-normal flex-1">{poData.projectIncharge}</p>
              </div>
            )}
            {(poData.contact || (selectedIncharge && (selectedIncharge.mobileNumber || selectedIncharge.mobile_number || selectedIncharge.contact))) && (
              <div className="flex items-start">
                <p className="text-[12px] font-medium text-[#3f3f3f] leading-normal w-[111px]">Contact</p>
                <p className="text-[12px] font-medium text-black leading-normal mx-1">:</p>
                <p className="text-[12px] font-medium text-[#a6a6a6] leading-normal flex-1">
                  {poData.contact || selectedIncharge?.mobileNumber || selectedIncharge?.mobile_number || selectedIncharge?.contact}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Filled State extras (items) - Show when fields are filled OR after opening add items OR in edit mode */}
      {(hasOpenedAdd || !isEmptyState || isEditMode) && (
        <>
          {/* Items Section - Show only when all three fields are filled */}
          {(!isEmptyState || isEditMode) && poData.vendorName && poData.projectName && poData.projectIncharge && (
            <div className="flex flex-col flex-1 min-h-0 mx-4 mb-4">
              {/* Items Header - Fixed */}
              <div className="flex-shrink-0 flex items-center gap-2 mb-2 border-b border-[#E0E0E0] pb-2">
                <p className="text-[14px] font-medium text-black leading-normal">Items</p>
                <input
                  type="text"
                  value={items.length}
                  readOnly
                  className="w-[30px] h-[30px] border border-[rgba(0,0,0,0.16)] rounded-full px-2 text-[12px] font-medium text-black bg-gray-200 text-center"
                />
                <div className="ml-auto cursor-pointer" onClick={() => setShowSearchItemsModal(true)}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="7" cy="7" r="5.5" stroke="#747474" strokeWidth="1.5" />
                    <path d="M11 11L14 14" stroke="#747474" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              {/* Items List - Scrollable */}
              {items.length > 0 && (
                <div className="flex-1 overflow-y-auto scrollbar-hide">
                  <div className="space-y-2">
                  {items.map((item) => {
                    const minSwipeDistance = 50;
                    const handleTouchStart = (e, itemId) => {
                      const touch = e.touches[0];
                      setSwipeStates(prev => ({
                        ...prev,
                        [itemId]: {
                          startX: touch.clientX,
                          currentX: touch.clientX,
                          isSwiping: false
                        }
                      }));
                    };
                    const handleTouchMove = (e, itemId) => {
                      const touch = e.touches[0];
                      const state = swipeStates[itemId];
                      if (!state) return;
                      const deltaX = touch.clientX - state.startX;
                      // Only allow swiping left (negative deltaX) to reveal buttons
                      if (deltaX < 0) {
                        e.preventDefault();
                        setSwipeStates(prev => ({
                          ...prev,
                          [itemId]: {
                            ...prev[itemId],
                            currentX: touch.clientX,
                            isSwiping: true
                          }
                        }));
                      }
                    };
                    const handleTouchEnd = (itemId) => {
                      const state = swipeStates[itemId];
                      if (!state) return;
                      const deltaX = state.currentX - state.startX;
                      const absDeltaX = Math.abs(deltaX);
                      if (absDeltaX >= minSwipeDistance) {
                        if (deltaX < 0) {
                          // Swiped left (reveal buttons) - only expand this card
                          setExpandedItemId(itemId);
                        } else {
                          // Swiped right (hide buttons)
                          setExpandedItemId(null);
                        }
                      } else {
                        // Small movement - snap back or close if already expanded
                        if (expandedItemId === itemId) {
                          setExpandedItemId(null);
                        }
                      }
                      // Reset swipe state
                      setSwipeStates(prev => {
                        const newState = { ...prev };
                        delete newState[itemId];
                        return newState;
                      });
                    };
                    return (
                      <ItemCard
                        key={item.id}
                        item={item}
                        isExpanded={expandedItemId === item.id}
                        swipeState={swipeStates[item.id]}
                        onSwipeStart={handleTouchStart}
                        onSwipeMove={handleTouchMove}
                        onSwipeEnd={handleTouchEnd}
                        onEdit={() => {
                          setExpandedItemId(null);
                          setEditingItem(item);
                          setHasOpenedAdd(true);
                          setShowAddItems(true);
                        }}
                        onDelete={() => {
                          setExpandedItemId(null);
                          handleDeleteItem(item.id);
                        }}
                      />
                    );
                  })}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
        </div>
      )}
      {/* Add Button - Fixed position (only enabled when all required fields are filled and on create tab) */}
      {/* Show "+ New" button after PDF generation, show "+" button otherwise */}
      {activeTab === 'create' && (
        <AddButton 
          onClick={isPdfGenerated ? handleNewPO : () => {
            setHasOpenedAdd(true);
            setEditingItem(null);
            setShowAddItems(true);
          }} 
          disabled={isPdfGenerated ? false : !areFieldsFilled}
          showNew={isPdfGenerated}
        />
      )}
      {/* Floating WhatsApp Button - Show after PDF generation (only on create tab) */}
      {activeTab === 'create' && isPdfGenerated && (
        <button
          type="button"
          onClick={shareViaWhatsApp}
          className="fixed right-7 bottom-[180px] w-[48px] h-[48px] rounded-full bg-[#25D366] flex items-center justify-center shadow-lg z-40 hover:bg-[#20BA5A] transition-colors"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.386 1.262.617 1.694.789.712.276 1.36.237 1.871.144.571-.104 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" fill="white"/>
          </svg>
        </button>
      )}
      {/* Bottom Navigation */}
      <BottomNav activeTab="home" />
      {/* Modals */}
      <AddItemsToPO
        isOpen={showAddItems}
        onClose={() => {
          setShowAddItems(false);
          setEditingItem(null);
        }}
        onAdd={handleAddItem}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        initialData={editingItem ? {
          itemName: editingItem.name ? editingItem.name.split(',')[0].trim() : '',
          model: editingItem.model || '',
          brand: editingItem.brand || '',
          type: editingItem.type || '',
          quantity: editingItem.quantity ? String(editingItem.quantity) : '',
          category: editingItem.name ? editingItem.name.split(',')[1]?.trim() || '' : '',
          itemId: editingItem.itemId || null,
          brandId: editingItem.brandId || null,
          modelId: editingItem.modelId || null,
          typeId: editingItem.typeId || null,
          categoryId: editingItem.categoryId || null,
        } : {}}
      />
      <DatePickerModal
        isOpen={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onConfirm={handleDateConfirm}
        initialDate={poData.date}
      />
      <DeleteConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setItemToDelete(null);
        }}
        onConfirm={confirmDelete}
      />
      <SelectVendorModal
        isOpen={showVendorModal && !isEditFromHistory}
        onClose={() => setShowVendorModal(false)}
        onSelect={(value) => {
          // Prevent vendor change when editing from History page
          if (isEditFromHistory) {
            setShowVendorModal(false);
            return;
          }
          const selectedOption = vendorNameOptions.find(opt => opt.value === value);
          setSelectedVendor(selectedOption ? { id: selectedOption.id, name: value } : null);
          setPoData({ ...poData, vendorName: value });
          setShowVendorModal(false);
        }}
        selectedValue={poData.vendorName}
        options={vendorOptions}
        fieldName="Vendor"
        onAddNew={handleAddNewVendor}
      />
      <SelectVendorModal
        isOpen={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        onSelect={(value) => {
          const selectedOption = siteOptions.find(opt => opt.value === value);
          setSelectedSite(selectedOption ? { id: selectedOption.id, name: value } : null);
          setPoData({ ...poData, projectName: value });
          setShowProjectModal(false);
        }}
        selectedValue={poData.projectName}
        options={projectOptions}
        fieldName="Project"
        onAddNew={handleAddNewProject}
      />
      <SelectVendorModal
        isOpen={showInchargeModal}
        onClose={() => setShowInchargeModal(false)}
        onSelect={(value) => {
          const selectedEmployee = employeeList.find(emp => {
            const empName = emp.employeeName || emp.name || emp.fullName || emp.employee_name || '';
            return empName === value;
          });
          setSelectedIncharge(selectedEmployee ? { 
            id: selectedEmployee.id, 
            name: value,
            mobileNumber: selectedEmployee.employee_mobile_number || selectedEmployee.mobileNumber || selectedEmployee.mobile_number || selectedEmployee.contact || ''
          } : null);
          setPoData({ 
            ...poData, 
            projectIncharge: value,
            contact: selectedEmployee ? (selectedEmployee.employee_mobile_number || selectedEmployee.mobileNumber || selectedEmployee.mobile_number || selectedEmployee.contact || '') : poData.contact
          });
          setShowInchargeModal(false);
        }}
        selectedValue={poData.projectIncharge}
        options={inchargeOptions}
        fieldName="Project Incharge"
        onAddNew={handleAddNewIncharge}
      />
      <SearchItemsModal
        isOpen={showSearchItemsModal}
        onClose={() => setShowSearchItemsModal(false)}
        onAdd={handleSearchAdd}
        getAvailableItems={getAvailableItems}
        existingItems={items}
      />
      </div>
    </div>
  );
};
export default PurchaseOrder;