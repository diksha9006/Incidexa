import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext.jsx';

// Charts are drawn with SVG, which needs real colour values (not CSS variables).
// This reads the current theme's colours from the stylesheet and updates when the theme changes.
const read = () => {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  return {
    text: v('--text'),
    muted: v('--muted'),
    line: v('--line'),
    surface: v('--surface'),
    accent: v('--accent'),
    created: v('--st-open'),
    resolved: v('--st-resolved'),
    activity: v('--st-investigating'),
    severity: { Critical: v('--sev-critical'), High: v('--sev-high'), Medium: v('--sev-medium'), Low: v('--sev-low') },
    status: { Open: v('--st-open'), Investigating: v('--st-investigating'), Resolved: v('--st-resolved') },
    health: { Operational: v('--h-operational'), Degraded: v('--h-degraded'), Outage: v('--h-outage') },
  };
};

export default function useChartColors() {
  const { theme } = useTheme();
  const [colors, setColors] = useState(read);
  useEffect(() => setColors(read()), [theme]);
  return colors;
}
