import { useState } from 'react';

export function usePerformanceFilters() {
  const [selectedUnit, setSelectedUnit] = useState<string[]>([]);
  const [selectedEselonIII, setSelectedEselonIII] = useState<string[]>([]);
  const [selectedEselonIV, setSelectedEselonIV] = useState<string[]>([]);
  const [selectedEselon, setSelectedEselon] = useState<string[]>([]);
  const [selectedUnitEselon, setSelectedUnitEselon] = useState<string[]>([]);

  const resetAllFilters = () => {
    setSelectedUnit([]);
    setSelectedEselonIII([]);
    setSelectedEselonIV([]);
    setSelectedEselon([]);
    setSelectedUnitEselon([]);
  };

  return {
    selectedUnit,
    setSelectedUnit,
    selectedEselonIII,
    setSelectedEselonIII,
    selectedEselonIV,
    setSelectedEselonIV,
    selectedEselon,
    setSelectedEselon,
    selectedUnitEselon,
    setSelectedUnitEselon,
    resetAllFilters,
  };
}
