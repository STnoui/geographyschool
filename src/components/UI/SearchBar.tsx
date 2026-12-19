import { memo, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { SearchCloseIcon } from './icons';
import SearchDropdown from './SearchDropdown';
import { initializeSearchEngine, searchPlaces, type SearchResult } from '../../utils/searchEngine';
import type { Translation } from '../../utils/translations';

interface SearchBarProps {
    translations: Translation;
    language: string;
    onOpenChange: (open: boolean) => void;
    /** height the results need below the bar's row; 0 while none show */
    onBodyHeight: (height: number) => void;
    onSelect: (result: SearchResult) => void;
    /** changes when another panel opens: the search closes */
    closeSignal: number;
}

const DEBOUNCE_MS = 80;
const MAX_RESULTS = 8;
/** The search field and its results. The glass shape around them is drawn by TopBar. */
const SearchBar = ({ translations, language, onOpenChange, onBodyHeight, onSelect, closeSignal }: SearchBarProps) => {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [answer, setAnswer] = useState<{ query: string; results: SearchResult[] }>({ query: '', results: [] });
    const [selected, setSelected] = useState(0);
    const [bodyHeight, setBodyHeight] = useState(0);
    const input = useRef<HTMLInputElement>(null);
    const listboxId = useId();
    const trimmed = query.trim();

    // the place data is most of a megabyte: fetched when the pointer reaches the bar (or it gets focus),
    // so a lesson that never searches never downloads it
    const boot = () => {
        setFailed(false);
        void initializeSearchEngine().then(
            () => { setReady(true); setFailed(false); },
            error => { console.error('[search]', error); setFailed(true); }
        );
    };

    useEffect(() => onOpenChange(open), [open, onOpenChange]);

    useEffect(() => {
        if (!open || !trimmed) return;
        const timer = window.setTimeout(() => searchPlaces(
            trimmed,
            MAX_RESULTS,
            language,
            results => {
                setReady(true);
                setFailed(false);
                setAnswer({ query: trimmed, results });
                setSelected(0);
            },
            error => {
                console.error('[search]', error);
                setFailed(true);
            }
        ), DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [open, trimmed, language]);

    // results of an earlier query stay up while the next one is on its way
    const results = open && trimmed ? answer.results : [];
    const activeIndex = results.length ? Math.min(selected, results.length - 1) : -1;
    const status = failed ? 'error' : !ready ? 'loading' : results.length ? 'results' : 'empty';
    const showBody = open && Boolean(trimmed) && (failed || !ready || results.length > 0 || answer.query === trimmed);
    useEffect(() => onBodyHeight(showBody ? bodyHeight : 0), [showBody, bodyHeight, onBodyHeight]);

    const close = () => {
        setOpen(false);
        setQuery('');
        setAnswer({ query: '', results: [] });
        input.current?.blur();
    };
    // another panel opened: closed while rendering, so the old results never show for a frame
    const [seenClose, setSeenClose] = useState(closeSignal);
    if (closeSignal !== seenClose) {
        setSeenClose(closeSignal);
        setOpen(false);
        setQuery('');
        setAnswer({ query: '', results: [] });
    }
    useEffect(() => { if (closeSignal) input.current?.blur(); }, [closeSignal]);

    const select = (result: SearchResult) => {
        onSelect(result);
        close();
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') return close();
        if (!results.length) return;
        if (event.key === 'ArrowDown') setSelected(i => (i + 1) % results.length);
        else if (event.key === 'ArrowUp') setSelected(i => (i - 1 + results.length) % results.length);
        else if (event.key === 'Enter') select(results[Math.min(selected, results.length - 1)]);
        else return;
        event.preventDefault();
    };

    return (
        <div className="search-content" onPointerEnter={boot}>
            <div className="search-row">
                <button
                    type="button"
                    className={`search-icon ${open ? 'is-close' : ''}`}
                    aria-label={translations.ui.searchPlaceholder}
                    // mousedown would blur the input before the click decides what to do
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => (open ? close() : input.current?.focus())}
                >
                    <SearchCloseIcon open={open} size={20} />
                </button>
                <input
                    ref={input}
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={showBody}
                    aria-controls={showBody && status === 'results' ? listboxId : undefined}
                    aria-activedescendant={showBody && status === 'results' && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
                    className="search-input"
                    value={query}
                    placeholder={translations.ui.searchPlaceholder}
                    aria-label={translations.ui.searchPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={event => setQuery(event.target.value)}
                    onFocus={() => { setOpen(true); boot(); }}
                    onBlur={() => { if (!query) setOpen(false); }}
                    onKeyDown={onKeyDown}
                />
            </div>
            <SearchDropdown
                listboxId={listboxId}
                results={results}
                status={status}
                isVisible={showBody}
                onHeight={setBodyHeight}
                selectedIndex={Math.max(0, activeIndex)}
                onSelect={select}
                onHover={setSelected}
                highlightText={trimmed}
                language={language}
                translations={translations}
            />
        </div>
    );
};

export default memo(SearchBar);
