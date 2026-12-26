import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

interface Choice {
  id: string;
  label: string;
  preview?: string;
}

interface FlowerSelectProps<T extends Choice> {
  label: string;
  options: T[];
  value: T;
  onChange: (next: T) => void;
}

function ChoiceLabel({ choice }: { choice: Choice }) {
  return (
    <>
      {choice.preview && <img src={choice.preview} alt="" draggable={false} />}
      <span>{choice.label}</span>
    </>
  );
}

export function FlowerSelect<T extends Choice>({
  label, options, value, onChange,
}: FlowerSelectProps<T>) {
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const selected = options.findIndex((option) => option.id === value.id);

  useEffect(() => {
    if (active !== null) {
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
    }
  }, [active]);

  function choose(index: number) {
    setActive(null);
    if (index !== selected) onChange(options[index]);
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const index = active ?? selected;
    switch (event.key) {
      case "ArrowDown":
        setActive(Math.min(index + 1, options.length - 1));
        break;
      case "ArrowUp":
        setActive(Math.max(index - 1, 0));
        break;
      case "Home":
        setActive(0);
        break;
      case "End":
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        if (active === null) setActive(selected);
        else choose(active);
        break;
      case "Escape":
        setActive(null);
        break;
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.altKey || event.metaKey) return;
        const match = options.findIndex((item) =>
          item.label.toLowerCase().startsWith(event.key.toLowerCase())
        );
        if (match < 0) return;
        setActive(match);
      }
    }
    event.preventDefault();
  }

  return (
    <div className="flower-select">
      <button
        type="button"
        className="flower-trigger"
        role="combobox"
        aria-label={label}
        aria-expanded={active !== null}
        aria-controls={active !== null ? listId : undefined}
        aria-activedescendant={active !== null ? `${listId}-${active}` : undefined}
        onClick={(event) => {
          event.currentTarget.focus();
          setActive(active === null ? selected : null);
        }}
        onBlur={() => setActive(null)}
        onKeyDown={handleKey}
      >
        <ChoiceLabel choice={value} />
      </button>
      {active !== null && (
        <ul
          id={listId}
          ref={list}
          role="listbox"
          aria-label={label}
          className="flower-options"
          data-lenis-prevent
          onMouseDown={(event) => event.preventDefault()}
        >
          {options.map((option, index) => (
            <li
              key={option.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === selected}
              className={index === active ? "is-active" : undefined}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(index)}
            >
              <ChoiceLabel choice={option} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
