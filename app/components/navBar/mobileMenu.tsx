import { Dialog, DialogPanel } from "@headlessui/react";
import React, { useEffect, useState } from "react";
import { Link, NavLink as NavLinkBase } from "react-router";
import Button from "../button";
import MenuIcon from "./menuIcon";

// Each row slides in from the left, one after the other on enter. On leave the
// delay is reset so the whole list fades together: the burger blur timer in
// navBar.tsx assumes the leave transition is done within 350ms.
const itemClassName =
  "transition duration-200 ease-out delay-[calc(var(--i)*40ms)] group-data-closed:delay-0 group-data-closed:opacity-0 motion-safe:group-data-closed:-translate-x-4 motion-reduce:transition-none";

const NavLink: React.FC<{
  children: React.ReactNode;
  to: string;
  index: number;
  onDismiss: () => void;
}> = ({ children, to, index, onDismiss }) => (
  <li className={itemClassName} style={{ "--i": index } as React.CSSProperties}>
    <NavLinkBase
      to={to}
      onClick={onDismiss}
      prefetch="intent"
      className={({ isActive }) =>
        `relative block p-3 pl-12 text-xl no-underline transition-[translate,background-color] duration-150 hover:bg-gray-100 active:bg-purple-50 motion-safe:active:translate-x-1 motion-reduce:transition-none ${
          isActive
            ? "font-semibold text-purple-700"
            : "font-medium text-gray-800"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={`absolute top-2 bottom-2 left-6 w-1 origin-top rounded-full bg-purple-600 transition-transform delay-[calc(var(--i)*40ms+100ms)] duration-300 ease-out group-data-closed:delay-0 motion-reduce:transition-none ${
              isActive ? "scale-y-100 group-data-closed:scale-y-0" : "scale-y-0"
            }`}
          />
          {children}
        </>
      )}
    </NavLinkBase>
  </li>
);

const MobileMenu: React.FC<{
  isOpen: boolean;
  onDismiss: () => void;
  closedByMouseRef: React.RefObject<boolean>;
}> = ({ isOpen, onDismiss, closedByMouseRef }) => {
  // Starts as a burger, then morphs into an X once mounted (and back on close).
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    const id = requestAnimationFrame(() => setShown(true));
    return () => {
      cancelAnimationFrame(id);
      setShown(false);
    };
  }, [isOpen]);

  return (
    <Dialog
      transition
      open={isOpen}
      onClose={onDismiss}
      className="group relative z-50 transition duration-300 ease-out data-closed:opacity-0 motion-reduce:transition-none"
    >
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        className="fixed inset-0 bg-white"
        onMouseDown={() => {
          closedByMouseRef.current = true;
        }}
        onTouchStart={() => {
          closedByMouseRef.current = true;
        }}
      >
        <DialogPanel aria-label="Menu">
          <button
            className={`fixed top-6 right-8 -m-3 p-3 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 lg:top-12 lg:right-[5rem]`}
            onClick={onDismiss}
          >
            <MenuIcon open={shown} />
            <span className="sr-only">Menu</span>
          </button>
          <span
            aria-hidden="true"
            className="fixed top-7 left-8 font-sans text-xl font-semibold text-gray-800 transition duration-300 ease-out group-data-closed:opacity-0 motion-reduce:transition-none lg:top-12 lg:left-[5rem] lg:text-2xl"
          >
            Yoga <span className="text-purple-600">by</span> Delphine
          </span>
          {/* rem, not spacing units: the space under the logo must grow with
              the text size, because the logo wraps when the text is enlarged. */}
          <ul className="block list-none pt-[6rem]">
            <NavLink to="/" index={0} onDismiss={onDismiss}>
              Accueil
            </NavLink>
            <NavLink to="/schedule" index={1} onDismiss={onDismiss}>
              Programme
            </NavLink>
            <NavLink to="/gift-cards" index={2} onDismiss={onDismiss}>
              Cartes-cadeaux
            </NavLink>
            <NavLink to="/videos" index={3} onDismiss={onDismiss}>
              Vidéos
            </NavLink>
            <NavLink to="/about" index={4} onDismiss={onDismiss}>
              A propos
            </NavLink>
            <NavLink to="/contact" index={5} onDismiss={onDismiss}>
              Contact
            </NavLink>
            <li
              className={`${itemClassName} motion-safe:group-data-closed:scale-95`}
              style={{ "--i": 6 } as React.CSSProperties}
            >
              <Button
                as={Link}
                variant="outline"
                colorScheme="purple"
                to="/schedule"
                onClick={onDismiss}
                className="mt-3 ml-12"
                responsive={false}
                size="xlarge"
                prefetch="intent"
              >
                Réserver
              </Button>
            </li>
          </ul>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default MobileMenu;
