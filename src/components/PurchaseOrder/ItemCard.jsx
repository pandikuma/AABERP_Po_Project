import React from 'react';
import Edit from '../Images/edit1.png'
import Delete from '../Images/delete.png'

// Reusable item card with swipe-to-reveal Edit/Delete buttons (like History page)
const ItemCard = ({
  item,
  onEdit,
  onDelete,
  isExpanded,
  onToggleExpand,      // kept for backward compatibility (click-to-expand if needed)
  onSwipeStart,
  onSwipeMove,
  onSwipeEnd,
  swipeState
}) => {
  if (!item) return null;

  const expanded = isExpanded || false;

  // Width of the combined action buttons (2 * 40px + gap)
  const buttonWidth = 96;

  // Calculate swipe offset for smooth animation
  const swipeOffset =
    swipeState && swipeState.isSwiping
      ? Math.max(-buttonWidth, swipeState.currentX - swipeState.startX)
      : expanded
        ? -buttonWidth
        : 0;

  const handleCardClick = (e) => {
    // Don't trigger if clicking on the action buttons
    if (e.target.closest('.action-button')) {
      return;
    }
    // Optional click-to-toggle if parent provided it
    if (onToggleExpand) {
      onToggleExpand();
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* Card */}
      <div
        className="flex-1 bg-white border border-[#E0E0E0] rounded-[8px] px-3 py-2 cursor-pointer transition-transform duration-300 ease-out"
        style={{
          transform: `translateX(${swipeOffset}px)`,
          touchAction: 'pan-y'
        }}
        onTouchStart={(e) => onSwipeStart && onSwipeStart(e, item.id)}
        onTouchMove={(e) => onSwipeMove && onSwipeMove(e, item.id)}
        onTouchEnd={() => onSwipeEnd && onSwipeEnd(item.id)}
        onClick={handleCardClick}
      >
        <div className="flex items-start justify-between gap-2">
          {/* Left: Item details */}
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-semibold text-black leading-snug truncate">
              {item.name}
            </p>
            <div className="mt-1 space-y-0.5">
              {item.model && (
                <p className="text-[11px] font-medium text-[#777777] leading-snug truncate">
                  {item.model}
                </p>
              )}
              {(item.brand || item.type) && (
                <p className="text-[11px] font-medium text-[#9E9E9E] leading-snug truncate">
                  {item.brand && item.type
                    ? `${item.brand} • ${item.type}`
                    : item.brand || item.type}
                </p>
              )}
            </div>
          </div>
          {/* Right: Qty / Price (only when collapsed) */}
          {!expanded && (
            <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
              <p className="text-[12px] font-semibold text-black leading-snug">
                {item.quantity} Qty
              </p>
              <p className="text-[12px] font-semibold text-black leading-snug">
                ₹{item.price || 0}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons - Behind the card on the right, revealed on swipe */}
      <div
        className="absolute right-0 top-0 flex gap-2 flex-shrink-0 z-0"
        style={{
          opacity:
            expanded ||
              (swipeState && swipeState.isSwiping && swipeOffset < -20)
              ? 1
              : 0,
          transition: 'opacity 0.2s ease-out',
          pointerEvents: expanded ? 'auto' : 'none'
        }}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit && onEdit();
          }}
          className="action-button w-[40px] h-[66px] bg-[#007233] rounded-[6px] flex items-center justify-center gap-1.5 hover:bg-[#22a882] transition-colors shadow-sm"
        >
          <img src={Edit} alt="Edit" className="w-[18px] h-[18px]" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete && onDelete();
          }}
          className="action-button w-[40px] h-[66px] bg-[#E4572E] flex rounded-[6px] items-center justify-center gap-1.5 hover:bg-[#cc4d26] transition-colors shadow-sm"
        >
          <img src={Delete} alt="Delete" className="w-[18px] h-[18px]" />
        </button>
      </div>
    </div>
  );
};

export default ItemCard;


