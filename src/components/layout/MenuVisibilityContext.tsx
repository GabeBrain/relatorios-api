import { createContext, useContext } from 'react';

export const MenuVisibilityContext = createContext<{ hidden: boolean; toggle: () => void } | null>(null);
export const useMenuVisibility = () => useContext(MenuVisibilityContext);
