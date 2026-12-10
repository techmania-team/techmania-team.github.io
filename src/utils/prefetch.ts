import type { UseQueryOptions } from '@pinia/colada'
import type { Pinia } from 'pinia'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { useQueryCache } from '@pinia/colada'
import { isAxiosError } from 'axios'
import validator from 'validator'
import { useNotFoundStore } from '@/stores/notFound'

/**
 * preFetch for a page that shows one document by id.
 *
 * Warms the same cache entry the page reads, so it is not fetched twice, and
 * refresh() reuses still-fresh data, so navigating back does not refetch.
 * When the API answers 404, or 400 for an id that is not one, the layout
 * renders the 404 page in place of this one. Any other failure leaves the page
 * to render and retry on the client, so a hiccup in the API does not tell
 * crawlers the page is gone.
 */
export async function prefetchById<TData, TError, TDataInitial extends TData | undefined>(
  { currentRoute, store }: { currentRoute: RouteLocationNormalizedLoaded; store: Pinia },
  id: string,
  query: (id: string) => UseQueryOptions<TData, TError, TDataInitial>,
): Promise<void> {
  const notFound = useNotFoundStore(store)
  // Already a 404, e.g. an unknown locale, see src/boot/i18n.ts
  if (notFound.path === currentRoute.fullPath) return

  // Route params come decoded, so an id like ../skins/<id> or ?start=0 would
  // reach a different API route. Only an ObjectId can name a document.
  if (!validator.isMongoId(id)) {
    notFound.path = currentRoute.fullPath
    return
  }

  const queryCache = useQueryCache(store)
  try {
    await queryCache.refresh(queryCache.ensure(query(id)))
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined
    if (status === 400 || status === 404) {
      notFound.path = currentRoute.fullPath
    }
  }
}
