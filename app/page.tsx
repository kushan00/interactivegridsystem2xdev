'use client';
import React, { useState, useRef, useEffect } from 'react';

// Grid configuration
const GRID_COLUMNS = 10;
const GRID_GAP = 8;

// Type definitions
interface Box {
  id: number;
  col: number;
  row: number;
  width: number;
  height: number;
  color: string;
}

interface Position {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface SelectedBox extends Box, Position {}

interface DragStart {
  x: number;
  y: number;
}

interface ResizeStart {
  width: number;
  height: number;
  x: number;
  y: number;
}

const InteractiveGridSystem: React.FC = () => {
  const [boxes, setBoxes] = useState<Box[]>([
    { id: 1, col: 0, row: 0, width: 2, height: 1, color: 'bg-blue-500' },
    { id: 2, col: 2, row: 0, width: 3, height: 2, color: 'bg-purple-500' },
    { id: 3, col: 5, row: 0, width: 2, height: 1, color: 'bg-pink-500' },
    { id: 4, col: 0, row: 1, width: 2, height: 2, color: 'bg-green-500' },
    { id: 5, col: 7, row: 0, width: 3, height: 1, color: 'bg-orange-500' },
  ]);
  
  const [selectedBox, setSelectedBox] = useState<SelectedBox | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<DragStart>({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState<ResizeStart>({ width: 0, height: 0, x: 0, y: 0 });
  const gridRef = useRef<HTMLDivElement>(null);

  // Calculate cell size based on container width
  const [cellSize, setCellSize] = useState<number>(0);

  useEffect(() => {
    const updateCellSize = (): void => {
      if (gridRef.current) {
        const containerWidth: number = gridRef.current.offsetWidth;
        const calculatedCellSize: number = (containerWidth - (GRID_COLUMNS - 1) * GRID_GAP) / GRID_COLUMNS;
        setCellSize(calculatedCellSize);
      }
    };

    updateCellSize();
    window.addEventListener('resize', updateCellSize);
    return () => window.removeEventListener('resize', updateCellSize);
  }, []);

  // Calculate position from grid coordinates
  const getPositionFromGrid = (col: number, row: number, width: number, height: number): Position => {
    const left: number = col * (cellSize + GRID_GAP);
    const top: number = row * (cellSize + GRID_GAP);
    const boxWidth: number = width * cellSize + (width - 1) * GRID_GAP;
    const boxHeight: number = height * cellSize + (height - 1) * GRID_GAP;
    return { left, top, width: boxWidth, height: boxHeight };
  };

  // Calculate grid coordinates from position
  const getGridFromPosition = (left: number, top: number, width: number, height: number): Omit<Box, 'id' | 'color'> => {
    const col: number = Math.round(left / (cellSize + GRID_GAP));
    const row: number = Math.round(top / (cellSize + GRID_GAP));
    const gridWidth: number = Math.max(1, Math.round(width / (cellSize + GRID_GAP)));
    const gridHeight: number = Math.max(1, Math.round(height / (cellSize + GRID_GAP)));
    
    return {
      col: Math.max(0, Math.min(col, GRID_COLUMNS - gridWidth)),
      row: Math.max(0, row),
      width: Math.min(gridWidth, GRID_COLUMNS - col),
      height: gridHeight
    };
  };

  // Handle box selection
  const handleBoxClick = (box: Box, e: React.MouseEvent<HTMLDivElement>): void => {
    if ((e.target as HTMLElement).classList.contains('resize-handle')) return;
    
    if (selectedBox?.id === box.id) return;
    
    setSelectedBox({
      ...box,
      ...getPositionFromGrid(box.col, box.row, box.width, box.height)
    });
  };

  // Handle dragging
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>): void => {
    if ((e.target as HTMLElement).classList.contains('resize-handle')) return;
    
    if (!selectedBox) return;
    
    setIsDragging(true);
    setDragStart({
      x: e.clientX - selectedBox.left,
      y: e.clientY - selectedBox.top
    });
  };

  const handleMouseMove = (e: MouseEvent): void => {
    if (!gridRef.current) return;

    const rect: DOMRect = gridRef.current.getBoundingClientRect();
    
    if (isDragging && selectedBox) {
      const newLeft: number = Math.max(0, Math.min(e.clientX - rect.left - dragStart.x, rect.width - selectedBox.width));
      const newTop: number = Math.max(0, e.clientY - rect.top - dragStart.y);
      
      setSelectedBox({
        ...selectedBox,
        left: newLeft,
        top: newTop
      });
    }
    
    if (isResizing && selectedBox) {
      const newWidth: number = Math.max(cellSize, e.clientX - rect.left - selectedBox.left);
      const newHeight: number = Math.max(cellSize, e.clientY - rect.top - selectedBox.top);
      
      setSelectedBox({
        ...selectedBox,
        width: newWidth,
        height: newHeight
      });
    }
  };

  const handleMouseUp = (): void => {
    if (isDragging || isResizing) {
      setIsDragging(false);
      setIsResizing(false);
    }
  };

  // Handle resize start
  const handleResizeStart = (e: React.MouseEvent<HTMLDivElement>): void => {
    e.stopPropagation();
    
    if (!selectedBox) return;
    
    setIsResizing(true);
    setResizeStart({
      width: selectedBox.width,
      height: selectedBox.height,
      x: e.clientX,
      y: e.clientY
    });
  };

  // Deselect and snap to grid
  const handleDeselect = (): void => {
    if (selectedBox) {
      const gridCoords = getGridFromPosition(
        selectedBox.left,
        selectedBox.top,
        selectedBox.width,
        selectedBox.height
      );
      
      setBoxes(boxes.map(box => 
        box.id === selectedBox.id
          ? { ...box, ...gridCoords }
          : box
      ));
      
      setSelectedBox(null);
    }
  };

  // Add new box
  const addBox = (): void => {
    const colors: string[] = ['blue', 'purple', 'pink', 'green', 'orange', 'red', 'yellow', 'indigo'];
    const newBox: Box = {
      id: Date.now(),
      col: 0,
      row: Math.max(...boxes.map(b => b.row + b.height), 0),
      width: 2,
      height: 1,
      color: `bg-${colors[Math.floor(Math.random() * colors.length)]}-500`
    };
    setBoxes([...boxes, newBox]);
  };

  // Delete selected box
  const deleteBox = (): void => {
    if (selectedBox) {
      setBoxes(boxes.filter(box => box.id !== selectedBox.id));
      setSelectedBox(null);
    }
  };

  useEffect(() => {
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, selectedBox, dragStart, cellSize]);

  // Calculate max rows for grid container
  const maxRows: number = Math.max(
    ...boxes.map(box => box.row + box.height),
    selectedBox ? Math.ceil((selectedBox.top + selectedBox.height) / (cellSize + GRID_GAP)) : 0,
    3
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            Interactive Grid System
          </h1>
          <p className="text-slate-400 text-sm md:text-base">
            Click to select, drag to move, resize from bottom-right corner. Click outside to snap to grid.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={addBox}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors text-sm md:text-base"
          >
            + Add Box
          </button>
          {selectedBox && (
            <>
              <button
                onClick={deleteBox}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors text-sm md:text-base"
              >
                Delete Selected
              </button>
              <button
                onClick={handleDeselect}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors text-sm md:text-base"
              >
                Snap to Grid
              </button>
              <div className="px-4 py-2 bg-slate-700 text-white rounded-lg font-medium text-sm md:text-base">
                Selected: Box #{selectedBox.id}
              </div>
            </>
          )}
        </div>

        {/* Grid Container */}
        <div
          ref={gridRef}
          className="relative bg-slate-800/50 backdrop-blur rounded-xl p-4 md:p-6 border border-slate-700 overflow-hidden"
          style={{
            minHeight: `${maxRows * (cellSize + GRID_GAP) + 100}px`
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && selectedBox) {
              handleDeselect();
            }
          }}
        >
          {/* Grid Lines (Visual Guide) */}
          <div className="absolute inset-0 pointer-events-none opacity-20">
            {Array.from({ length: GRID_COLUMNS }).map((_, i) => (
              <div
                key={`col-${i}`}
                className="absolute top-0 bottom-0 border-l border-slate-600"
                style={{
                  left: `${i * (cellSize + GRID_GAP)}px`
                }}
              />
            ))}
          </div>

          {/* Unselected Boxes (Grid Layout) */}
          {boxes.map((box: Box) => {
            if (selectedBox?.id === box.id) return null;
            
            const pos: Position = getPositionFromGrid(box.col, box.row, box.width, box.height);
            
            return (
              <div
                key={box.id}
                className={`absolute ${box.color} rounded-lg cursor-pointer transition-all hover:scale-105 hover:shadow-xl border-2 border-transparent hover:border-white/30`}
                style={{
                  left: `${pos.left}px`,
                  top: `${pos.top}px`,
                  width: `${pos.width}px`,
                  height: `${pos.height}px`,
                }}
                onClick={(e) => handleBoxClick(box, e)}
              >
                <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm md:text-base">
                  #{box.id}
                </div>
              </div>
            );
          })}

          {/* Selected Box (Absolute Positioning) */}
          {selectedBox && (
            <div
              className={`absolute ${boxes.find(b => b.id === selectedBox.id)?.color} rounded-lg cursor-move border-2 border-white shadow-2xl ring-4 ring-white/20`}
              style={{
                left: `${selectedBox.left}px`,
                top: `${selectedBox.top}px`,
                width: `${selectedBox.width}px`,
                height: `${selectedBox.height}px`,
              }}
              onMouseDown={handleMouseDown}
            >
              <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm md:text-base">
                #{selectedBox.id}
                <span className="ml-2 text-xs opacity-75">Selected</span>
              </div>
              
              {/* Resize Handle */}
              <div
                className="resize-handle absolute bottom-0 right-0 w-6 h-6 bg-white rounded-tl-lg cursor-se-resize hover:bg-blue-400 transition-colors"
                onMouseDown={handleResizeStart}
              >
                <svg className="w-4 h-4 absolute bottom-0.5 right-0.5 text-slate-800" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6L14 10L10 14V6Z" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Info Panel */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-slate-700">
            <h3 className="text-white font-semibold mb-2 text-sm md:text-base">Grid Info</h3>
            <p className="text-slate-400 text-xs md:text-sm">Columns: {GRID_COLUMNS}</p>
            <p className="text-slate-400 text-xs md:text-sm">Total Boxes: {boxes.length}</p>
            <p className="text-slate-400 text-xs md:text-sm">Cell Size: {cellSize.toFixed(0)}px</p>
          </div>
          
          {selectedBox && (
            <>
              <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-slate-700">
                <h3 className="text-white font-semibold mb-2 text-sm md:text-base">Position</h3>
                <p className="text-slate-400 text-xs md:text-sm">Left: {selectedBox.left.toFixed(0)}px</p>
                <p className="text-slate-400 text-xs md:text-sm">Top: {selectedBox.top.toFixed(0)}px</p>
              </div>
              
              <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 border border-slate-700">
                <h3 className="text-white font-semibold mb-2 text-sm md:text-base">Size</h3>
                <p className="text-slate-400 text-xs md:text-sm">Width: {selectedBox.width.toFixed(0)}px</p>
                <p className="text-slate-400 text-xs md:text-sm">Height: {selectedBox.height.toFixed(0)}px</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default InteractiveGridSystem;