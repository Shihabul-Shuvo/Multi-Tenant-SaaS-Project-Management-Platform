import { Button } from './Button'

interface LoadMoreProps {
  shown: number
  total: number
  noun: string
  query: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }
}

export function LoadMore({ shown, total, noun, query }: LoadMoreProps) {
  if (!query.hasNextPage) return null
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
      <span className="text-muted">
        Showing {shown} of {total} {noun}
      </span>
      <Button disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
        {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
      </Button>
    </div>
  )
}
