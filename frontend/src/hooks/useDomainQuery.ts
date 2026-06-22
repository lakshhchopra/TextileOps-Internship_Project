import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useFilterStore } from '@/store/filterStore';

/** Shared hook for every "overview" analytics endpoint: applies the global
 * date preset + plant filter from the filter store and caches by query key. */
export function useDomainQuery<T = any>(key: string, path: string, extraParams: Record<string, string | undefined> = {}, enabled = true) {
  const { preset, plantId } = useFilterStore();
  return useQuery<T>({
    queryKey: [key, preset, plantId, extraParams],
    queryFn: async () => {
      const params = { preset, plantId, ...extraParams };
      const res = await api.get(path, { params });
      return res.data;
    },
    enabled,
    staleTime: 60_000,
  });
}

export function useListQuery<T = any>(key: string, path: string, params: Record<string, string | number | undefined> = {}, enabled = true) {
  const { preset, plantId } = useFilterStore();
  return useQuery<T>({
    queryKey: [key, 'list', preset, plantId, params],
    queryFn: async () => {
      const res = await api.get(path, { params: { preset, plantId, ...params } });
      return res.data;
    },
    enabled,
    staleTime: 30_000,
  });
}
