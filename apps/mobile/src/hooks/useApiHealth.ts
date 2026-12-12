import { useQuery } from '@tanstack/react-query';

import { fetchHealth } from '@/lib/api';

export function useApiHealth() {
  return useQuery({
    queryKey: ['api', 'health'],
    queryFn: fetchHealth,
    staleTime: 60_000,
    retry: 1,
  });
}
