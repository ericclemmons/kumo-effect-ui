/**
 * A loaded resource as the Artifacts parts read it. React's resource carries
 * `refetch`, `loadMore` and `retry` callbacks; here they're the caller's
 * messages, filled in by the part that owns the request.
 */
import type { ArtifactsError, ArtifactsPage } from "./artifacts-types.ts";

export interface ArtifactsResource<T, M = never> {
  readonly data?: T | undefined;
  readonly error?: ArtifactsError | undefined;
  readonly isLoading?: boolean | undefined;
  readonly isFetching?: boolean | undefined;
  /** Loads it again from the first page. */
  readonly refetch?: M | undefined;
}

export interface ArtifactsLoadedList<T, M = never> extends ArtifactsResource<
  ArtifactsPage<T>,
  M
> {
  readonly loadMore: M;
  readonly failed?: "initial" | "more" | undefined;
  readonly retry: M;
}
