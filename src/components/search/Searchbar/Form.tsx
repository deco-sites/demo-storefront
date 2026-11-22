/**
 * Search form. Submits to /s?q=<term>; as the user types, suggestions are
 * fetched from the configured loader and rendered inline.
 */
import { useEffect, useRef } from "react";
import { useStore } from "@tanstack/react-store";
import { Suggestion } from "@decocms/apps-commerce/types";
import { SEARCHBAR_INPUT_FORM_ID, SEARCHBAR_POPUP_ID } from "../../../constants";
import Icon from "../../ui/Icon";
import Suggestions from "./Suggestions";
import { type Resolved } from "~/types/deco";
import { useSuggestions } from "~/sdk/useSuggestions";

const SUGGESTIONS_DEBOUNCE_MS = 300;

// When user clicks on the search button, navigate it to
export const ACTION = "/s";
// Querystring param used when navigating the user
export const NAME = "q";

export interface SearchbarProps {
  /**
   * @title Placeholder
   * @description Search bar default placeholder message
   * @default What are you looking for?
   */
  placeholder?: string;
  /** @description Loader to run when suggesting new elements */
  loader: Resolved<Suggestion | null>;
}

export default function Searchbar({
  placeholder = "What are you looking for?",
  loader,
}: SearchbarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { payload, setQuery } = useSuggestions(loader);
  const suggestion = useStore(payload.store, (state) => state);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const handleInputChange = (value: string) => {
    if (!loader) return;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setQuery(value), SUGGESTIONS_DEBOUNCE_MS);
  };
  useEffect(() => () => clearTimeout(debounceRef.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isK = e.key === "k" || e.key === "K";
      if (e.metaKey && isK) {
        const popup = document.getElementById(SEARCHBAR_POPUP_ID) as HTMLInputElement | null;
        if (popup) {
          popup.checked = true;
          inputRef.current?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const onSubmit = () => {
    const term = inputRef.current?.value;
    if (term) {
      // `dispatch` exists at runtime (set up by the framework's DECO.events
      // bootstrap), but @decocms/apps' ambient Window.DECO type only declares
      // `subscribe`. Cast through the real shape to dispatch programmatically.
      const events = window.DECO?.events as unknown as
        | { dispatch?: (event: unknown) => void }
        | undefined;
      events?.dispatch?.({
        name: "search",
        params: { search_term: term },
      });
    }
  };

  return (
    <div className="w-full grid gap-8 px-4 py-6" style={{ gridTemplateRows: "min-content auto" }}>
      <form
        id={SEARCHBAR_INPUT_FORM_ID}
        action={ACTION}
        className="flex items-center gap-3"
        onSubmit={onSubmit}
      >
        <button
          type="submit"
          className="btn btn-ghost btn-square no-animation shrink-0"
          aria-label="Search"
          form={SEARCHBAR_INPUT_FORM_ID}
          tabIndex={-1}
        >
          <Icon id="search" />
        </button>
        <input
          ref={inputRef}
          autoFocus
          tabIndex={0}
          className="grow border-0 border-b border-ink/15 bg-transparent pb-2 text-base text-ink outline-none placeholder:text-muted focus:border-ink/40"
          name={NAME}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => handleInputChange(e.target.value)}
        />
        <label
          className="btn btn-ghost btn-square hidden shrink-0 sm:inline-flex no-animation"
          htmlFor={SEARCHBAR_POPUP_ID}
          aria-label="Toggle searchbar"
        >
          <Icon id="close" />
        </label>
      </form>

      <Suggestions suggestion={suggestion} />
    </div>
  );
}
