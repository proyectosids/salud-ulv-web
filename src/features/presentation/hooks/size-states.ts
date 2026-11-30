// Ancho real de un elemento: las gráficas se dibujan a ese tamaño para que se
// lean igual en el celular, la laptop y la computadora.
import { useLayoutEffect, useRef, useState } from "react";

// Devuelve la referencia para el elemento y su ancho en píxeles (0 = sin medir).
export function useElementWidth<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const [width, setWidth] = useState(0);

    useLayoutEffect(() => {
        const element = ref.current;
        if (!element) return;
        // Avisa al empezar a observar y cada vez que cambia el tamaño.
        const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [ref, width] as const;
}
