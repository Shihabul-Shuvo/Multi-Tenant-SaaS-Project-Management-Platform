import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api, type Params } from './client'
import type { Page } from './types'

const MAX_PAGE_SIZE = 100

/** Query keys are the URL, prefixed by how it is loaded: 'one', 'all' or 'pages'. */
export function useOne<T>(path: string, params?: Params, options?: { refetchInterval: number }) {
  return useQuery({
    queryKey: ['one', path, params],
    queryFn: () => api.get<T>(path, params),
    ...options,
  })
}

/** Loads a whole collection. Meant for short lists such as members or projects. */
export function useAll<T>(path: string, params?: Params) {
  return useQuery({
    queryKey: ['all', path, params],
    queryFn: async () => {
      const items: T[] = []
      for (let page = 1, more = true; more; page++) {
        const data = await api.get<Page<T>>(path, { ...params, page, page_size: MAX_PAGE_SIZE })
        items.push(...data.results)
        more = data.next !== null
      }
      return items
    },
  })
}

/** Loads a long list one page at a time. */
export function usePages<T>(path: string, params: Params = {}) {
  return useInfiniteQuery({
    queryKey: ['pages', path, params],
    queryFn: ({ pageParam }) => api.get<Page<T>>(path, { ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _pages, page) => (lastPage.next ? page + 1 : undefined),
    select: ({ pages }) => ({
      total: pages[0].count,
      items: pages.flatMap((page) => page.results),
    }),
    placeholderData: keepPreviousData,
  })
}

/**
 * One change can touch lists, counts, the activity feed and more, so every
 * success refetches whatever is on screen. The mutation stays pending until then.
 */
export function useApiMutation<TInput = void, TOutput = unknown>(
  mutationFn: (input: TInput) => Promise<TOutput>,
) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries() })
}

/** Deletes what the current page shows and moves on to another page. */
export function useDeleteAndLeave(path: string, nextPage: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => api.delete(path),
    onSuccess: () => {
      // Refetching now would ask for the deleted object. The next page loads fresh data.
      void queryClient.invalidateQueries({ refetchType: 'none' })
      navigate(nextPage)
    },
  })
}
