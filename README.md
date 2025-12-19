# Purchase Order Management App

A React-based mobile application for managing Purchase Orders, built to match the Figma design specifications exactly.

## Features

- **Create Purchase Orders**: Create new POs with vendor, project, and incharge details
- **Add Items**: Add items to purchase orders with full details (name, model, brand, type, quantity)
- **Item Management**: View, edit, and delete items from purchase orders
- **Search Functionality**: Search for items quickly
- **Category Selection**: Organize items by categories (Electricals, Plumbing, Paint, Carpentry)
- **Date Picker**: Select dates for purchase orders
- **Form Validation**: Real-time validation for quantity and required fields
- **Responsive Design**: Mobile-first design matching Figma specifications

## Project Structure

```
src/
├── components/
│   ├── AddButton.jsx          # Floating add button
│   ├── AddItemsToPO.jsx        # Add items modal/form
│   ├── BottomNav.jsx           # Bottom navigation bar
│   ├── CategorySelectModal.jsx # Category selection modal
│   ├── DatePickerModal.jsx     # Date picker modal
│   ├── DeleteConfirmModal.jsx  # Delete confirmation modal
│   ├── Header.jsx              # Top header component
│   ├── ItemCard.jsx            # Item display card with swipe actions
│   ├── PurchaseOrder.jsx       # Main PO component
│   └── Tabs.jsx                # Tab navigation
├── App.js                      # Main app component
├── App.css                     # App-specific styles
├── index.js                    # Entry point
└── index.css                   # Global styles with Tailwind
```

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

The app will open at `http://localhost:3000`

## Build for Production

```bash
npm run build
```

## Design Specifications

This application is built to match the Figma design exactly, including:
- **Colors**: Exact color codes from Figma (#eb2f8e, #26bf94, #e4572e, etc.)
- **Typography**: Manrope font family with exact weights and sizes
- **Spacing**: Precise spacing and padding matching the design
- **Components**: All screens and flows from the Figma design
- **Interactions**: Modal dialogs, form validation, and user flows

## Key Components

### PurchaseOrder
Main component that manages the purchase order state and displays all screens:
- PO creation form
- Items list
- Search functionality
- Integration with all modals

### AddItemsToPO
Modal component for adding items with:
- Form fields (Item Name, Model, Brand, Type, Quantity)
- Category selection
- Quantity validation
- Error handling

### ItemCard
Displays individual items with:
- Item details (name, brand, model, type)
- Quantity and price
- Swipe actions for edit/delete

## Technologies Used

- **React 18.2.0**: UI library
- **Tailwind CSS 3.4.0**: Utility-first CSS framework
- **React Scripts 5.0.1**: Build tooling

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Notes

- The app is designed for mobile viewport (360px width)
- All measurements and colors match the Figma design exactly
- Image assets from Figma are referenced via localhost URLs (you may need to update these)


