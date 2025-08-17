'use client';

import { useState, useEffect, useRef, ReactNode } from 'react';

interface VirtualGridProps {
  items: Array<{ id: string; [key: string]: unknown }>;
  renderItem: (item: { id: string; [key: string]: unknown }, index: number) => ReactNode;
  itemHeight: number;
  containerHeight: number;
  itemsPerRow: number;
}

export default function VirtualGrid({ items, renderItem, itemHeight, containerHeight, itemsPerRow }: VirtualGridProps) {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const rowCount = Math.ceil(items.length / itemsPerRow);
  const totalHeight = rowCount * itemHeight;
  const visibleRowCount = Math.ceil(containerHeight / itemHeight) + 2; // Buffer rows
  const startRow = Math.floor(scrollTop / itemHeight);
  const endRow = Math.min(startRow + visibleRowCount, rowCount);

  const visibleItems = [];
  for (let row = startRow; row < endRow; row++) {
    for (let col = 0; col < itemsPerRow; col++) {
      const index = row * itemsPerRow + col;
      if (index < items.length) {
        visibleItems.push({
          item: items[index],
          index,
          top: row * itemHeight,
          left: (col * 100) / itemsPerRow
        });
      }
    }
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      setScrollTop(container.scrollTop);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      ref={containerRef}
      className="overflow-auto"
      style={{ height: containerHeight }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        {visibleItems.map(({ item, index, top, left }) => (
          <div
            key={item.id || index}
            style={{
              position: 'absolute',
              top,
              left: `${left}%`,
              width: `${100 / itemsPerRow}%`,
              height: itemHeight
            }}
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    </div>
  );
}