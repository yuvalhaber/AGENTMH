import React from 'react';

function DonutChart({ data, total }) {
  const size = 280;
  const strokeWidth = 40;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  // Calculate segments
  let currentOffset = 0;
  const segments = data.map((item, index) => {
    const percentage = total > 0 ? item.value / total : 0;
    const segmentLength = percentage * circumference;
    const offset = currentOffset;
    currentOffset += segmentLength;

    return {
      ...item,
      offset,
      length: segmentLength,
      percentage
    };
  });

  return (
    <div className="donut-chart-container">
      <svg className="donut-chart" viewBox={`0 0 ${size} ${size}`}>
        {/* Background circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--primary-bg)"
          strokeWidth={strokeWidth}
        />

        {/* Data segments */}
        {segments.map((segment, index) => (
          <circle
            key={index}
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={-segment.offset}
            style={{
              transition: 'stroke-dasharray 0.5s ease-out, stroke-dashoffset 0.5s ease-out'
            }}
          />
        ))}
      </svg>
      <div className="donut-center">
        <div className="donut-label">סה"כ</div>
        <div className="donut-total">{total}</div>
        <div className="donut-label">תשובות</div>
      </div>
    </div>
  );
}

export default DonutChart;
