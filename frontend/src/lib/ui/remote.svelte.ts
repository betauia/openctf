import { errorMessage } from "#library/utils.js";

type Options<T> = {
  query: () => string;
  search: () => string;
  version: () => unknown;
  preloaded: (query: string) => T | undefined;
  load: (query: string) => Promise<T>;
  failure: string;
};

export function remote<T>(options: Options<T>) {
  let rows = $state.raw<T>();
  let error = $state("");
  let lastSearch = "";

  $effect(() => {
    options.version();
    const query = options.query();
    const search = options.search();
    const delay = search === lastSearch ? 0 : 250;
    lastSearch = search;

    const preloaded = options.preloaded(query);
    if (preloaded !== undefined) {
      rows = preloaded;
      error = "";
      return;
    }

    let stale = false;
    const timer = setTimeout(() => {
      options
        .load(query)
        .then((result) => {
          if (stale) return;
          rows = result;
          error = "";
        })
        .catch((e) => {
          if (!stale) error = errorMessage(e, options.failure);
        });
    }, delay);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  });

  return {
    get rows() {
      return rows;
    },
    get error() {
      return error;
    },
  };
}
