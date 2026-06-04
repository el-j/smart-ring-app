import { useMemo, useState } from "react";
import type { DataSources } from "../types/models";

export const useDataSources = () => {
  const [sources, setSources] = useState<DataSources>({});
  const [selectedKey, setSelectedKey] = useState("");
  const [search, setSearch] = useState("");

  const selected = selectedKey ? sources[selectedKey] : undefined;
  const tableColumns = useMemo(() => selected?.columns ?? [], [selected]);
  const tableRows = useMemo(() => selected?.rows ?? [], [selected]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return tableRows;
    const query = search.toLowerCase();
    return tableRows.filter((row) => Object.values(row).some((value) => String(value).toLowerCase().includes(query)));
  }, [tableRows, search]);

  return {
    sources,
    selectedKey,
    selected,
    tableColumns,
    tableRows,
    filteredRows,
    search,
    setSources,
    setSelectedKey,
    setSearch
  };
};
