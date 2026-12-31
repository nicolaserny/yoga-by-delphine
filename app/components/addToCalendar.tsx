import {
  Description,
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import clsx from "clsx";
import { addMinutes, format } from "date-fns";
import { fr } from "date-fns/locale";
import React, { useEffect, useRef, useState } from "react";
import {
  type CalendarEvent,
  getGoogleCalendarUrl,
  getIcsPath,
  getOutlookCalendarUrl,
} from "~/utils/calendar";

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const CalendarPlusIcon = () => (
  <svg {...iconProps} width="20" height="20" className="shrink-0">
    <path d="M21 12V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2h7M3 10h18M8 3v4M16 3v4M18 15v6M15 18h6" />
  </svg>
);

const NewTabIcon = () => (
  <svg
    {...iconProps}
    width="18"
    height="18"
    className="shrink-0 text-purple-600"
  >
    <path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4" />
  </svg>
);

const DownloadIcon = () => (
  <svg
    {...iconProps}
    width="18"
    height="18"
    className="shrink-0 text-purple-600"
  >
    <path d="M12 4v11M7.5 11l4.5 4.5L16.5 11M5 20h14" />
  </svg>
);

const CloseIcon = () => (
  <svg {...iconProps} width="22" height="22">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

const optionClassName =
  "flex min-h-14 items-center justify-between gap-3 rounded-lg px-3 py-2 text-base font-semibold text-gray-900 no-underline hover:bg-purple-100 focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:outline-hidden sm:min-h-12 sm:text-sm";

const menuGap = 8;
// Enough for the whole menu, at the default text size of 16px.
const menuHeight = 300;

/**
 * Where the drop-down goes from the `sm` breakpoint up: under the button, else
 * above it, else beside it (phones in landscape). It is never squeezed next to
 * the button: a cut menu looks like it has a single option.
 */
function getMenuPosition(button: HTMLElement): React.CSSProperties {
  const { top, bottom, left, right } = button.getBoundingClientRect();
  const { clientWidth } = document.documentElement;
  const { innerHeight } = window;
  const textScale =
    parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
  const neededHeight = menuHeight * textScale;

  let menuTop = bottom + menuGap;
  let menuRight = clientWidth - right;
  if (menuTop + neededHeight > innerHeight) {
    if (top - menuGap >= neededHeight) {
      return {
        "--menu-right": `${menuRight}px`,
        "--menu-top": "auto",
        "--menu-bottom": `${innerHeight - top + menuGap}px`,
        "--menu-max-height": `${top - 2 * menuGap}px`,
      } as React.CSSProperties;
    }
    menuTop = Math.max(
      menuGap,
      Math.min(top, innerHeight - neededHeight - menuGap),
    );
    menuRight = clientWidth - left + menuGap;
  }
  return {
    "--menu-right": `${menuRight}px`,
    "--menu-top": `${menuTop}px`,
    "--menu-bottom": "auto",
    "--menu-max-height": `${innerHeight - menuTop - menuGap}px`,
  } as React.CSSProperties;
}

const AddToCalendar: React.FC<{
  courseTitle: string;
  /** Class date as shown on the card (Paris wall-clock time). */
  date: Date;
  event: CalendarEvent;
  /** Show the text next to the icon. */
  labelled?: boolean;
}> = ({ courseTitle, date, event, labelled = false }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<React.CSSProperties>();
  const close = () => setIsOpen(false);
  const updatePosition = () => {
    if (buttonRef.current) {
      setPosition(getMenuPosition(buttonRef.current));
    }
  };
  const open = () => {
    // Opening locks the page, which would stop a smooth scroll (after a Tab)
    // before the button is on screen.
    buttonRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "instant",
    });
    updatePosition();
    setIsOpen(true);
  };
  // The window can be resized or rotated while the menu is open.
  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen]);
  const day = format(date, "EEEE d MMMM", { locale: fr });
  const startTime = format(date, "HH'h'mm");
  const endTime =
    event.durationMinutes &&
    format(addMinutes(date, event.durationMinutes), "HH'h'mm");

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={open}
        aria-label={`Ajouter à l'agenda : ${courseTitle}, ${day} à ${startTime}`}
        className={clsx(
          "flex min-h-11 items-center justify-center gap-2 rounded-lg border border-purple-700 bg-white font-medium text-purple-700 transition-colors hover:bg-purple-100 focus:outline-hidden focus-visible:ring-3 focus-visible:ring-purple-300",
          labelled ? "w-full px-5 py-2 text-base sm:w-auto" : "w-11",
        )}
      >
        <CalendarPlusIcon />
        {labelled && "Ajouter à l'agenda"}
      </button>
      <Dialog
        transition
        open={isOpen}
        onClose={close}
        className="relative z-50"
      >
        <DialogBackdrop
          transition
          className="bg-gray-1000/55 fixed inset-0 transition-opacity duration-200 data-closed:opacity-0 motion-reduce:transition-none sm:bg-transparent"
        />
        {/* border-transparent: only visible in forced-colors mode. */}
        <DialogPanel
          transition
          style={position}
          className="fixed inset-x-0 bottom-0 max-h-dvh overflow-y-auto rounded-t-2xl border-t border-transparent bg-white px-3 pt-5 pb-7 transition duration-200 ease-out data-closed:translate-y-full motion-reduce:transition-none sm:inset-x-auto sm:top-(--menu-top) sm:right-(--menu-right) sm:bottom-(--menu-bottom) sm:max-h-(--menu-max-height) sm:w-72 sm:rounded-xl sm:border sm:border-gray-200 sm:p-2 sm:shadow-xl sm:data-closed:translate-y-0 sm:data-closed:opacity-0"
        >
          <div className="flex items-start justify-between gap-3 pb-3 pl-3 sm:py-2 sm:pr-3">
            <div>
              <DialogTitle
                as="p"
                className="text-lg leading-snug font-semibold text-gray-900 sm:sr-only"
              >
                Ajouter à l'agenda
              </DialogTitle>
              <p className="mt-1 text-sm leading-normal text-gray-700 sm:mt-0">
                <span className="block sm:hidden">{courseTitle}</span>
                <span className="inline-block first-letter:uppercase">
                  {day}, {startTime}
                  {endTime && ` – ${endTime}`}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Fermer"
              className="-mt-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-gray-800 focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:outline-hidden sm:hidden"
            >
              <CloseIcon />
            </button>
          </div>
          <ul>
            <li>
              <a
                onClick={close}
                href={getGoogleCalendarUrl(event)}
                target="_blank"
                rel="noreferrer noopener"
                className={optionClassName}
              >
                <span>
                  Google Agenda <span className="sr-only">(nouvel onglet)</span>
                </span>
                <NewTabIcon />
              </a>
            </li>
            <li>
              <a
                onClick={close}
                href={getOutlookCalendarUrl(event)}
                target="_blank"
                rel="noreferrer noopener"
                className={optionClassName}
              >
                <span>
                  Outlook.com <span className="sr-only">(nouvel onglet)</span>
                </span>
                <NewTabIcon />
              </a>
            </li>
            <li>
              <a
                onClick={close}
                href={getIcsPath(event)}
                className={optionClassName}
              >
                <span>
                  Apple et autres agendas{" "}
                  <span className="block text-xs font-medium text-gray-700">
                    Fichier .ics
                  </span>
                </span>
                <DownloadIcon />
              </a>
            </li>
          </ul>
          <Description className="mx-3 mt-2 border-t border-gray-200 pt-3 text-sm leading-normal text-gray-800 sm:pb-2 sm:text-xs">
            {event.notice}
          </Description>
        </DialogPanel>
      </Dialog>
    </>
  );
};

export default AddToCalendar;
