// Menú lateral del panel. Las secciones sin pantalla se muestran deshabilitadas.
// Responsivo: en pantallas angostas es una barra arriba y las secciones se
// despliegan con el botón "Menú". Sus estilos pasaron a side-menu.css.
import { useId, useState } from "react";
import logo from "../../../../assets/logoV1.png";
import { CloseIcon, MenuIcon } from "./icons";
import "./side-menu.css";

// UC-601: se agregó "Exportar datos" al final de las secciones.
// UC-301: se habilitó "Antropometría".
// UC-201 (ejercicios): "Actividad física" pasó a ser la sección "Ejercicios".
// UC-501: se agregó "Grupos" antes de "Exportar datos".
// Perfil: reemplaza al botón deshabilitado "Opciones".
export type PanelSection = "users" | "anthropometrics" | "exercises" | "groups" | "export" | "profile";

interface SideMenuProps {
    section: PanelSection;
    onSelect: (section: PanelSection) => void;
    onLogout: () => void;
}

// Logo, secciones y cierre de sesión.
export function SideMenu({ section, onSelect, onLogout }: SideMenuProps) {
    // Solo se usa en pantallas angostas.
    const [open, setOpen] = useState(false);
    const listID = useId();

    const choose = (next: PanelSection) => {
        // Desde el menú desplegado, la sección nueva se ve desde arriba.
        if (open) window.scrollTo(0, 0);
        setOpen(false);
        onSelect(next);
    };

    const item = (id: PanelSection, label: string) => (
        <button type="button" className="side-item" aria-current={section === id ? "page" : undefined}
            onClick={() => choose(id)}>
            {label}
        </button>
    );

    return (
        <nav className={open ? "side-menu is-open" : "side-menu"} aria-label="Secciones"
            onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
            <div className="side-header">
                <div className="side-logo">
                    <img src={logo} alt="Salud Institucional, Universidad Linda Vista" />
                </div>
                <button type="button" className="side-toggle" aria-expanded={open} aria-controls={listID}
                    onClick={() => setOpen((value) => !value)}>
                    {open ? <CloseIcon /> : <MenuIcon />}
                    Menú
                </button>
            </div>

            <div className="side-sections" id={listID}>
                <div className="side-group">
                    {item("users", "Usuarios")}
                    {item("anthropometrics", "Antropometría")}
                    {item("exercises", "Ejercicios")}
                    {item("groups", "Grupos")}
                    {item("export", "Exportar datos")}
                </div>

                <div className="side-group side-bottom">
                    {item("profile", "Perfil")}
                    <button type="button" className="side-item" onClick={onLogout}>Cerrar sesión</button>
                </div>
            </div>
        </nav>
    );
}
